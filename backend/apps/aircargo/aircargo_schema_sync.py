import os
import sys

# Ensure backend root is in sys.path
backend_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

import django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from django.apps import apps
from django.db import connection

def sync_schema():
    app_config = apps.get_app_config('aircargo')
    models = app_config.get_models()

    with connection.cursor() as cursor:
        for model in models:
            table_name = model._meta.db_table
            cursor.execute(f"SHOW TABLES LIKE '{table_name}'")
            if not cursor.fetchone():
                print(f"Table {table_name} does not exist!")
                continue

            cursor.execute(f"SHOW COLUMNS FROM `{table_name}`")
            existing_cols = {row[0]: row for row in cursor.fetchall()}

            for field in model._meta.fields:
                col_name = field.column
                if col_name not in existing_cols:
                    internal_type = field.get_internal_type()
                    col_type = "VARCHAR(255) NULL"
                    if internal_type in ('AutoField', 'BigAutoField', 'ForeignKey'):
                        col_type = "BIGINT NULL"
                    elif internal_type == 'CharField':
                        max_len = getattr(field, 'max_length', 255) or 255
                        col_type = f"VARCHAR({max_len}) NULL"
                    elif internal_type == 'TextField':
                        col_type = "LONGTEXT NULL"
                    elif internal_type == 'JSONField':
                        col_type = "JSON NULL"
                    elif internal_type == 'BooleanField':
                        col_type = "TINYINT(1) DEFAULT 0"
                    elif internal_type == 'IntegerField':
                        col_type = "INT NULL"
                    elif internal_type == 'DecimalField':
                        max_digits = getattr(field, 'max_digits', 12)
                        decimal_places = getattr(field, 'decimal_places', 2)
                        col_type = f"DECIMAL({max_digits},{decimal_places}) NULL"
                    elif internal_type == 'DateTimeField':
                        col_type = "DATETIME(6) NULL"
                    elif internal_type == 'DateField':
                        col_type = "DATE NULL"
                    elif internal_type == 'TimeField':
                        col_type = "TIME(6) NULL"
                    elif internal_type == 'UUIDField':
                        col_type = "CHAR(32) NULL"

                    sql = f"ALTER TABLE `{table_name}` ADD COLUMN `{col_name}` {col_type}"
                    print(f"Adding column {col_name} to {table_name}: {sql}")
                    try:
                        cursor.execute(sql)
                    except Exception as e:
                        print(f"Error executing {sql}: {e}")

    print("Schema sync check complete!")

if __name__ == '__main__':
    sync_schema()
