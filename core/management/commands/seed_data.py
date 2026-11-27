from django.core.management.base import BaseCommand
from core.db import db

class Command(BaseCommand):
    help = 'Seeds MongoDB (or Demo Data Store) with rich bilingual sample data for DukaanSaathi'

    def add_arguments(self, parser):
        parser.add_argument(
            '--reset',
            action='store_true',
            help='Reset all data collections before seeding',
        )

    def handle(self, *args, **options):
        self.stdout.write(self.style.NOTICE("Seeding DukaanSaathi database..."))
        db.reset_database()
        status = db.get_status()
        if status["connected"]:
            self.stdout.write(self.style.SUCCESS(
                f"[SUCCESS] Successfully seeded MongoDB database '{status['db_name']}'!"
            ))
        else:
            self.stdout.write(self.style.WARNING(
                f"[DEMO MODE] {status['message']}"
            ))

        self.stdout.write(
            f"Wholesalers: {status['counts']['wholesalers']}, "
            f"Products: {status['counts']['products']}, "
            f"Orders: {status['counts']['orders']}, "
            f"Inventory: {status['counts']['inventory']}, "
            f"Passbook: {status['counts']['passbook']}"
        )
