"""Exercise transaction rules without requiring a real Firebase account."""
import unittest
from unittest.mock import patch
from fastapi import HTTPException
from backend import firebase_service as storage
from backend.models import Planner

class Snapshot:
    def __init__(self, value):
        self.value = value
        self.exists = value is not None
    def to_dict(self):
        return self.value

class Reference:
    def __init__(self, db, key): self.db, self.key = db, key
    def get(self, transaction=None): return Snapshot(self.db.docs.get(self.key))

class FakeDatabase:
    def __init__(self): self.docs = {}
    def collection(self, name):
        db = self
        class Collection:
            def document(self, key): return Reference(db, (name, key))
        return Collection()
    def transaction(self): return self
    def set(self, ref, data): self.docs[ref.key] = data

class StorageTests(unittest.TestCase):
    def setUp(self):
        self.db = FakeDatabase()
        self.patches = [patch.object(storage, 'get_db', return_value=self.db),
                        patch.object(storage.firestore, 'transactional', side_effect=lambda f: f)]
        for p in self.patches: p.start(); self.addCleanup(p.stop)

    def test_revision_and_account_isolation(self):
        planner = Planner(tasks=[], blocks=[], goals=[], settings={'name':'Student','start':8,'end':22})
        self.assertEqual(storage.save_planner('alice', planner, 0), {'revision':1})
        with self.assertRaises(HTTPException) as error:
            storage.save_planner('alice', planner, 0)
        self.assertEqual(error.exception.status_code, 409)
        self.assertEqual(storage.get_planner('alice')['revision'], 1)
        self.assertEqual(storage.get_planner('bob'), {'data':None,'revision':0})
        self.assertEqual(storage.save_planner('bob', planner, 0), {'revision':1})

    def test_per_user_cap_does_not_increment_on_rejection(self):
        for _ in range(30): storage.reserve_ai_request('alice')
        before = {key:dict(value) for key,value in self.db.docs.items()}
        with self.assertRaises(HTTPException) as error: storage.reserve_ai_request('alice')
        self.assertEqual(error.exception.status_code, 429)
        self.assertEqual(self.db.docs, before)
        storage.reserve_ai_request('bob')

    def test_site_cap_applies_to_different_users(self):
        for i in range(200): storage.reserve_ai_request(str(i))
        with self.assertRaises(HTTPException) as error: storage.reserve_ai_request('next')
        self.assertEqual(error.exception.status_code, 429)
