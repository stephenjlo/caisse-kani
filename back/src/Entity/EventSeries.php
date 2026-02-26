<?php

declare(strict_types=1);

namespace App\Entity;

use ApiPlatform\Metadata\ApiResource;
use ApiPlatform\Metadata\Delete;
use ApiPlatform\Metadata\Get;
use ApiPlatform\Metadata\GetCollection;
use ApiPlatform\Metadata\Patch;
use ApiPlatform\Metadata\Post;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Component\Serializer\Annotation\Groups;
use Symfony\Component\Validator\Constraints as Assert;

#[ORM\Entity]
#[ApiResource(
    operations: [
        new GetCollection(security: "is_granted('ROLE_TREASURER')"),
        new Post(security: "is_granted('ROLE_TREASURER')"),
        new Get(security: "is_granted('ROLE_TREASURER')"),
        new Patch(security: "is_granted('ROLE_TREASURER')"),
        new Delete(security: "is_granted('ROLE_ADMIN')"),
    ],
    normalizationContext: ['groups' => ['event_series:read']],
    denormalizationContext: ['groups' => ['event_series:write']]
)]
class EventSeries
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    #[Groups(['event_series:read', 'event_occurrence:read'])]
    private ?int $id = null;

    #[ORM\ManyToOne]
    #[ORM\JoinColumn(nullable: false)]
    #[Assert\NotNull]
    #[Groups(['event_series:read', 'event_series:write', 'event_occurrence:read'])]
    private EventCategory $category;

    #[ORM\Column(length: 30)]
    #[Groups(['event_series:read', 'event_series:write'])]
    private string $recurrenceType = 'WEEKLY';

    #[ORM\Column(name: 'interval_value')]
    #[Assert\Positive]
    #[Groups(['event_series:read', 'event_series:write'])]
    private int $intervalValue = 2;

    #[ORM\Column(length: 20)]
    #[Groups(['event_series:read', 'event_series:write'])]
    private string $dayOfWeek = 'SUNDAY';

    #[ORM\Column(type: 'decimal', precision: 12, scale: 2)]
    #[Assert\PositiveOrZero]
    #[Groups(['event_series:read', 'event_series:write', 'event_occurrence:read'])]
    private string $amountPerOccurrence = '0.00';

    #[ORM\Column]
    #[Groups(['event_series:read', 'event_series:write'])]
    private bool $active = true;

    public function getId(): ?int
    {
        return $this->id;
    }

    public function getCategory(): EventCategory
    {
        return $this->category;
    }

    public function setCategory(EventCategory $category): self
    {
        $this->category = $category;

        return $this;
    }

    public function getRecurrenceType(): string
    {
        return $this->recurrenceType;
    }

    public function setRecurrenceType(string $recurrenceType): self
    {
        $this->recurrenceType = strtoupper($recurrenceType);

        return $this;
    }

    public function getIntervalValue(): int
    {
        return $this->intervalValue;
    }

    public function setIntervalValue(int $intervalValue): self
    {
        $this->intervalValue = $intervalValue;

        return $this;
    }

    public function getDayOfWeek(): string
    {
        return $this->dayOfWeek;
    }

    public function setDayOfWeek(string $dayOfWeek): self
    {
        $this->dayOfWeek = strtoupper($dayOfWeek);

        return $this;
    }

    public function getAmountPerOccurrence(): string
    {
        return $this->amountPerOccurrence;
    }

    public function setAmountPerOccurrence(string $amountPerOccurrence): self
    {
        $this->amountPerOccurrence = $amountPerOccurrence;

        return $this;
    }

    public function isActive(): bool
    {
        return $this->active;
    }

    public function setActive(bool $active): self
    {
        $this->active = $active;

        return $this;
    }

    public function __toString(): string
    {
        return sprintf('%s %s/%s', $this->category->getCode(), $this->amountPerOccurrence, $this->dayOfWeek);
    }
}
