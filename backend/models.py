"""Pydantic checks untrusted browser data before it reaches storage or Gemini."""
from datetime import date
from typing import Literal
from pydantic import BaseModel, Field, field_validator, model_validator


def valid_date(value):
    if value and (len(value) != 10 or date.fromisoformat(value).isoformat() != value):
        raise ValueError("Use a real YYYY-MM-DD date")
    return value


class Task(BaseModel):
    id: str = Field(max_length=100)
    title: str = Field(min_length=1, max_length=120)
    date: str
    time: str = Field(pattern=r"^([01]\d|2[0-3]):[0-5]\d$")
    minutes: int = Field(ge=1, le=600)
    category: Literal["violet", "blue", "green", "peach"]
    done: bool
    kind: Literal["task", "event"] = "task"
    location: str = Field(default="", max_length=300)
    notes: str = Field(default="", max_length=1500)
    session: str | None = None

    @field_validator("date")
    @classmethod
    def check_date(cls, value):
        if not value:
            raise ValueError("A date is required")
        return valid_date(value)

    @field_validator("session")
    @classmethod
    def check_session(cls, value):
        if value:
            from datetime import datetime
            parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
            if parsed.tzinfo is None:
                raise ValueError("Work sessions need a timezone")
        return value

    @field_validator("title")
    @classmethod
    def check_title(cls, value):
        if not value.strip():
            raise ValueError("A title is required")
        return value.strip()


class Block(BaseModel):
    id: str
    title: str = Field(min_length=1, max_length=160)
    day: int = Field(ge=0, le=6)
    start: str = Field(pattern=r"^([01]\d|2[0-3]):[0-5]\d$")
    end: str = Field(pattern=r"^([01]\d|2[0-3]):[0-5]\d$")
    category: str = Field(max_length=30)
    location: str = Field(default="", max_length=300)
    professor: str = Field(default="", max_length=200)
    courseCode: str = Field(default="", max_length=80)
    startDate: str = ""
    endDate: str = ""
    source: Literal["schedule-pdf"] | None = None

    @model_validator(mode="after")
    def check_range(self):
        valid_date(self.startDate)
        valid_date(self.endDate)
        if not self.title.strip() or self.end <= self.start:
            raise ValueError("Check class title and time range")
        if self.startDate and self.endDate and self.startDate > self.endDate:
            raise ValueError("Check semester dates")
        if self.source and not (self.startDate and self.endDate):
            raise ValueError("Imported classes need semester dates")
        return self


class Goal(BaseModel):
    id: str
    title: str = Field(min_length=1, max_length=300)
    step: str = Field(max_length=1000)
    minutes: int = Field(ge=1, le=600)
    completed: int = Field(ge=0)
    target: int = Field(gt=0)


class Settings(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    start: int = Field(ge=0, le=23)
    end: int = Field(ge=1, le=24)

    @model_validator(mode="after")
    def check_hours(self):
        if self.end <= self.start:
            raise ValueError("Planning end must be after start")
        return self


class Planner(BaseModel):
    tasks: list[Task] = Field(max_length=2000)
    blocks: list[Block] = Field(max_length=500)
    goals: list[Goal] = Field(max_length=200)
    settings: Settings


class SavePlanner(BaseModel):
    revision: int = Field(ge=0)
    data: Planner


class Draft(BaseModel):
    kind: Literal["task", "event"]
    title: str = Field(max_length=120)
    date: str
    time: str = Field(pattern=r"^$|^([01]\d|2[0-3]):[0-5]\d$")
    minutes: int | None = Field(ge=1, le=600)
    location: str = Field(max_length=300)
    notes: str = Field(max_length=1500)

    @field_validator("date")
    @classmethod
    def check_date(cls, value):
        return valid_date(value)


class Reply(BaseModel):
    intent: Literal["chat", "clarify", "draft", "cancel"]
    reply: str = Field(min_length=1, max_length=5000)
    draft: Draft | None

    @model_validator(mode="after")
    def check_intent(self):
        if self.intent in ("chat", "cancel") and self.draft is not None:
            raise ValueError("Conversation cannot create a calendar item")
        if self.intent == "draft" and self.draft is None:
            raise ValueError("Missing draft")
        if self.draft:
            missing = [name for name in ("title", "date", "time", "minutes") if not getattr(self.draft, name)]
            if missing and self.intent == "draft":
                self.intent = "clarify"
                self.reply = "What should I use for the " + ", ".join(missing) + "?"
        return self


class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    text: str = Field(max_length=5000)


class ImageInput(BaseModel):
    mimeType: Literal["image/png", "image/jpeg", "image/webp"]
    data: str = Field(min_length=1, max_length=5592408)


class ChatContext(BaseModel):
    localDate: str
    localTime: str = Field(pattern=r"^([01]\d|2[0-3]):[0-5]\d$")
    timezone: str = Field(max_length=100)
    scheduleSummary: str = Field(max_length=40000)

    @field_validator("localDate")
    @classmethod
    def check_date(cls, value):
        if not value:
            raise ValueError("Missing current date")
        return valid_date(value)


class ChatRequest(BaseModel):
    message: str = Field(max_length=3000)
    image: ImageInput | None = None
    history: list[ChatMessage] = Field(default_factory=list, max_length=10)
    pendingDraft: Draft | None = None
    context: ChatContext

    @model_validator(mode="after")
    def check_content(self):
        if not self.message.strip() and not self.image:
            raise ValueError("Enter a message or attach an image")
        return self


class ExtractedClass(BaseModel):
    title: str = Field(max_length=160)
    courseCode: str = Field(default="", max_length=80)
    days: list[int] = Field(max_length=7)
    start: str = Field(max_length=5)
    end: str = Field(max_length=5)
    location: str = Field(default="", max_length=300)
    professor: str = Field(default="", max_length=200)
    startDate: str = Field(default="", max_length=10)
    endDate: str = Field(default="", max_length=10)
    notes: str = Field(default="", max_length=500)

    @field_validator("days")
    @classmethod
    def check_days(cls, value):
        if any(day < 0 or day > 6 for day in value):
            raise ValueError("Invalid weekday")
        return value


class ExtractedSchedule(BaseModel):
    classes: list[ExtractedClass] = Field(max_length=60)
    warnings: list[str] = Field(default_factory=list, max_length=30)
