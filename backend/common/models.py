import uuid
from django.db import models
from django.utils import timezone


class BaseQuerySet(models.QuerySet):
    def active(self):
        return self.filter(is_deleted=False)


class BaseManager(models.Manager):
    def get_queryset(self):
        return BaseQuerySet(self.model, using=self._db).filter(is_deleted=False)

    def all_with_deleted(self):
        return BaseQuerySet(self.model, using=self._db)


class BaseModel(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, editable=False, unique=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)
    is_deleted = models.BooleanField(default=False, db_index=True)

    objects = BaseManager()
    all_objects = models.Manager()

    class Meta:
        abstract = True

    def soft_delete(self):
        self.is_deleted = True
        self.save(update_fields=['is_deleted', 'updated_at'])


class TenantAwareQuerySet(BaseQuerySet):
    def for_company(self, company_id):
        return self.filter(company_id=company_id)

    def for_companies(self, company_ids):
        return self.filter(company_id__in=company_ids)


class TenantAwareManager(BaseManager):
    def get_queryset(self):
        return TenantAwareQuerySet(self.model, using=self._db).filter(is_deleted=False)

    def for_company(self, company_id):
        return self.get_queryset().for_company(company_id)

    def for_companies(self, company_ids):
        return self.get_queryset().for_companies(company_ids)


class TenantAwareModel(BaseModel):
    """
    Abstract model enforcing multi-tenant isolation.
    Any model subclassing this must define or inherit a 'company' ForeignKey.
    """
    objects = TenantAwareManager()

    class Meta:
        abstract = True

