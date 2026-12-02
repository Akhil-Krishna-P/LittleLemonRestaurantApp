
from django.db import models


RESERVATION_SLOT_CHOICES = [
    (minutes, f"{minutes // 60:02d}:{minutes % 60:02d}")
    for minutes in range(17 * 60, 22 * 60, 30)
]


class Booking(models.Model):
    first_name = models.CharField(max_length=200)
    reservation_date = models.DateField()
    reservation_slot = models.SmallIntegerField(
        default=19 * 60,
        choices=RESERVATION_SLOT_CHOICES
    )

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["reservation_date", "reservation_slot"],
                name="unique_reservation_date_slot"
            )
        ]

    def __str__(self):
        return f"{self.first_name} - {self.reservation_date}"
