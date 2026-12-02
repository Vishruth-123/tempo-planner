"""One-time migration of an exported planner into an EMPTY Firebase account.
Run: python -m backend.import_planner path/to/tempo-planner.json FIREBASE_USER_UID
"""
import argparse
import json
from pathlib import Path
from .models import Planner
from .firebase_service import get_planner, save_planner

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('file')
    parser.add_argument('user_id', help='UID from Firebase Authentication > Users, not an email')
    args = parser.parse_args()
    data = Planner.model_validate(json.loads(Path(args.file).read_text()))
    current = get_planner(args.user_id)
    if current['data'] is not None:
        parser.error('Target account already has a planner. Import refused to avoid overwriting it.')
    # Revision check also protects against a save happening during the import.
    result = save_planner(args.user_id, data, current['revision'])
    print(f"Imported {len(data.tasks)} tasks/events, {len(data.blocks)} weekly meetings, {len(data.goals)} goals. Revision {result['revision']}.")

if __name__ == '__main__':
    main()
