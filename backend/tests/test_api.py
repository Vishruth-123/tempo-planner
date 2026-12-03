"""Run from root: python -m unittest discover -s backend/tests -v"""
import base64
import unittest
from unittest.mock import patch, Mock
from fastapi.testclient import TestClient
from fastapi import HTTPException
from backend.main import app
from backend.firebase_service import require_user
from backend.models import Planner, Reply
from backend.gemini_service import generate

DATA = {"tasks": [], "blocks": [], "goals": [], "settings": {"name": "Student", "start": 9, "end": 20}}
DRAFT = {"kind": "event", "title": "AIS meeting", "date": "", "time": "19:00", "minutes": None, "location": "ECSW 2.210", "notes": ""}
CHAT = {"message": "AIS meeting at 7pm", "history": [], "pendingDraft": None, "context": {"localDate": "2026-12-02", "localTime": "11:00", "timezone": "America/Chicago", "scheduleSummary": "{}"}}

class ApiTests(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)
        app.dependency_overrides[require_user] = lambda: "test-user"

    def tearDown(self):
        app.dependency_overrides.clear()

    def test_health_and_auth_required(self):
        self.assertEqual(self.client.get('/health').status_code, 200)
        app.dependency_overrides.clear()
        for path in ['/api/state', '/api/assistant', '/api/schedule-import']:
            response = self.client.get(path) if path == '/api/state' else self.client.post(path, json=CHAT)
            self.assertEqual(response.status_code, 401)

    def test_planner_roundtrip_and_revision_conflict(self):
        with patch('backend.routes.planner.save_planner', return_value={"revision": 1}) as save:
            result = self.client.put('/api/state', json={"revision": 0, "data": DATA})
            self.assertEqual(result.json(), {"revision": 1})
            self.assertEqual(save.call_args.args[0], 'test-user')
        with patch('backend.routes.planner.save_planner', side_effect=HTTPException(409, 'Reload')):
            self.assertEqual(self.client.put('/api/state', json={"revision": 0, "data": DATA}).status_code, 409)

    def test_bad_dates_and_unknown_kind_rejected(self):
        task = {"id":"1", "title":"Meeting", "date":"2026-02-30", "time":"19:00", "minutes":60,"category":"blue","done":False,"kind":"event"}
        response=self.client.put('/api/state',json={"revision":0,"data":{**DATA,"tasks":[task]}})
        self.assertEqual(response.status_code,422)
        task['date']='2026-12-03';task['kind']='arbitrary-command'
        self.assertEqual(self.client.put('/api/state',json={"revision":0,"data":{**DATA,"tasks":[task]}}).status_code,422)

    def test_unknown_ai_fields_do_not_autosave(self):
        reply=Reply.model_validate({"intent":"draft","reply":"Review","draft":DRAFT})
        self.assertEqual(reply.intent,'clarify');self.assertEqual(reply.draft.location,'ECSW 2.210')
        self.assertIn('date',reply.reply)
        with self.assertRaises(ValueError):Reply.model_validate({"intent":"chat","reply":"Hi","draft":DRAFT})

    def test_chat_and_image_request_go_to_provider(self):
        image={"mimeType":"image/png","data":base64.b64encode(b'\x89PNG\r\n\x1a\nfixture').decode()}
        result={"intent":"clarify","reply":"Which day?","draft":DRAFT}
        with patch('backend.config.GEMINI_API_KEY','fixture'),patch('backend.routes.assistant.reserve_ai_request'),patch('backend.gemini_service.generate',return_value=result) as provider:
            response=self.client.post('/api/assistant',json={**CHAT,"image":image})
            self.assertEqual(response.status_code,200)
            self.assertEqual(provider.call_args.args[1][1]['inlineData'],image)

    def test_bad_image_and_missing_key(self):
        with patch('backend.config.GEMINI_API_KEY',''):
            self.assertEqual(self.client.post('/api/assistant',json=CHAT).status_code,503)
        with patch('backend.config.GEMINI_API_KEY','fixture'),patch('backend.routes.assistant.reserve_ai_request') as quota:
            response=self.client.post('/api/assistant',json={**CHAT,"image":{"mimeType":"image/png","data":"bm90LXBuZw=="}})
            self.assertEqual(response.status_code,400);quota.assert_not_called()

    def test_pdf_extract_and_validation(self):
        with patch('backend.config.GEMINI_API_KEY','fixture'),patch('backend.routes.schedule.reserve_ai_request'),patch('backend.routes.schedule.extract_schedule',return_value={"classes":[],"warnings":["No classes"]}):
            self.assertEqual(self.client.post('/api/schedule-import',content=b'%PDF-1.7 fixture',headers={'Content-Type':'application/pdf'}).status_code,200)
            self.assertEqual(self.client.post('/api/schedule-import',content=b'wrong',headers={'Content-Type':'application/pdf'}).status_code,400)
            self.assertEqual(self.client.post('/api/schedule-import',content=b'%PDF-'+b'x'*(5*1024*1024),headers={'Content-Type':'application/pdf'}).status_code,413)

    def test_request_size_cap(self):
        response=self.client.post('/api/assistant',content=b'x'*(6*1024*1024+1),headers={'Content-Type':'application/json'})
        self.assertEqual(response.status_code,413)

    def test_gemini_errors_do_not_retry(self):
        with patch('backend.config.GEMINI_API_KEY','fixture'),patch('backend.gemini_service.requests.post',return_value=Mock(status_code=429)) as request:
            with self.assertRaises(HTTPException) as error:generate('test',[],2048)
            self.assertEqual(error.exception.status_code,429);self.assertEqual(request.call_count,1)

    def test_metadata_survives_validation(self):
        data=Planner.model_validate({**DATA,"tasks":[{"id":"event","title":"AIS meeting","date":"2026-12-03","time":"19:00","minutes":60,"category":"blue","done":False,"kind":"event","location":"ECSW 2.210"}]})
        self.assertEqual(data.tasks[0].location,'ECSW 2.210')

if __name__ == '__main__':unittest.main()
