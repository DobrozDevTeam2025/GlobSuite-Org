from django.core.management.base import BaseCommand
from apps.boe.boe_seed_data import seed_boe_demo_data


class Command(BaseCommand):
    help = 'Seeds idempotent synthetic multi-jurisdiction demo data for GlobSuite BOE Management.'

    def handle(self, *args, **options):
        msg = seed_boe_demo_data()
        self.stdout.write(self.style.SUCCESS(msg))
