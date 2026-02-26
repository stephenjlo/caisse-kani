<?php

declare(strict_types=1);

namespace App\Entity;

use ApiPlatform\Metadata\ApiResource;
use ApiPlatform\Metadata\Delete;
use ApiPlatform\Metadata\Get;
use ApiPlatform\Metadata\GetCollection;
use ApiPlatform\Metadata\Patch;
use ApiPlatform\Metadata\Post;
use App\Enum\OccurrenceStatus;
use Doctrine\Common\Collections\ArrayCollection;
use Doctrine\Common\Collections\Collection;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Component\Serializer\Annotation\Groups;
use Symfony\Component\Validator\Constraints as Assert;

#[ORM\Entity]
#[ApiResource(
    operations: [
        new GetCollection(security: "is_granted('ROLE_MEMBER')"),
        new Post(security: "is_granted('ROLE_TREASURER')"),
        new Get(security: "is_granted('ROLE_MEMBER')"),
        new Patch(security: "is_granted('ROLE_TREASURER')"),
        new Delete(security: "is_granted('ROLE_ADMIN')"),
    ],
    normalizationContext: ['groups' => ['event_occurrence:read']],
    denormalizationContext: ['groups' => ['event_occurrence:write']]
)]
class EventOccurrence
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    #[Groups(['event_occurrence:read', 'movement:read', 'payment_allocation:read', 'report:read'])]
    private ?int $id = null;

    #[ORM\ManyToOne]
    #[ORM\JoinColumn(nullable: false)]
    #[Assert\NotNull]
    #[Groups(['event_occurrence:read', 'event_occurrence:write', 'movement:read', 'payment_allocation:read'])]
    private EventSeries $series;

    #[ORM\ManyToOne]
    #[ORM\JoinColumn(nullable: false)]
    #[Assert\NotNull]
    #[Groups(['event_occurrence:read', 'event_occurrence:write', 'movement:read'])]
    private Period $period;

    #[ORM\Column(type: 'date_immutable')]
    #[Assert\NotNull]
    #[Groups(['event_occurrence:read', 'event_occurrence:write', 'movement:read', 'payment_allocation:read', 'report:read'])]
    private \DateTimeInterface $dateOccurrence;

    #[ORM\Column(enumType: OccurrenceStatus::class)]
    #[Groups(['event_occurrence:read', 'event_occurrence:write', 'report:read'])]
    private OccurrenceStatus $status = OccurrenceStatus::OPEN;

    /** @var Collection<int, PaymentAllocation> */
    #[ORM\OneToMany(mappedBy: 'eventOccurrence', targetEntity: PaymentAllocation::class)]
    private Collection $paymentAllocations;

    public function __construct()
    {
        $this->paymentAllocations = new ArrayCollection();
    }

    public function getId(): ?int
    {
        return $this->id;
    }

    public function getSeries(): EventSeries
    {
        return $this->series;
    }

    public function setSeries(EventSeries $series): self
    {
        $this->series = $series;

        return $this;
    }

    public function getPeriod(): Period
    {
        return $this->period;
    }

    public function setPeriod(Period $period): self
    {
        $this->period = $period;

        return $this;
    }

    public function getDateOccurrence(): \DateTimeInterface
    {
        return $this->dateOccurrence;
    }

    public function setDateOccurrence(\DateTimeInterface $dateOccurrence): self
    {
        $this->dateOccurrence = $dateOccurrence;

        return $this;
    }

    public function getStatus(): OccurrenceStatus
    {
        return $this->status;
    }

    public function setStatus(OccurrenceStatus $status): self
    {
        $this->status = $status;

        return $this;
    }

    /** @return Collection<int, PaymentAllocation> */
    public function getPaymentAllocations(): Collection
    {
        return $this->paymentAllocations;
    }

    public function __toString(): string
    {
        return sprintf('%s - %s', $this->series->getCategory()->getCode(), $this->dateOccurrence->format('Y-m-d'));
    }
}
