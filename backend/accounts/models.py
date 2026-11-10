from django.contrib.auth.models import AbstractUser, BaseUserManager
from django.db import models


class Organization(models.Model):
    """A client of the platform, e.g. a district health office or a university."""

    class OrgType(models.TextChoices):
        GOVERNMENT = "government", "Government"
        EDUCATION = "education", "Education"
        HEALTHCARE = "healthcare", "Healthcare"
        NGO = "ngo", "NGO"
        OTHER = "other", "Other"

    name = models.CharField(max_length=200, unique=True)
    org_type = models.CharField(
        max_length=20, choices=OrgType.choices, default=OrgType.OTHER
    )
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name


class UserManager(BaseUserManager):
    """Creates users that log in with an email address instead of a username."""

    use_in_migrations = True

    def _create_user(self, email, password, **extra_fields):
        if not email:
            raise ValueError("An email address is required.")
        email = self.normalize_email(email)
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_user(self, email, password=None, **extra_fields):
        extra_fields.setdefault("is_staff", False)
        extra_fields.setdefault("is_superuser", False)
        return self._create_user(email, password, **extra_fields)

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        extra_fields.setdefault("role", self.model.Role.ADMINISTRATOR)
        return self._create_user(email, password, **extra_fields)


class User(AbstractUser):
    """A person who logs in to the platform."""

    class Role(models.TextChoices):
        ADMINISTRATOR = "administrator", "Administrator"
        CAMPAIGN_MANAGER = "campaign_manager", "Campaign Manager"
        COMMUNICATION_TEAM = "communication_team", "Communication Team"

    username = None  # we log in with email instead
    email = models.EmailField(unique=True)
    role = models.CharField(
        max_length=30, choices=Role.choices, default=Role.COMMUNICATION_TEAM
    )
    organization = models.ForeignKey(
        Organization,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name="users",
    )

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = []

    objects = UserManager()

    def __str__(self):
        return self.email