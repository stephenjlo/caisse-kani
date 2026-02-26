<?php

declare(strict_types=1);

namespace App\Entity;

use ApiPlatform\Metadata\ApiResource;
use ApiPlatform\Metadata\Get;
use ApiPlatform\Metadata\GetCollection;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Component\Serializer\Annotation\Groups;
use Symfony\Component\Validator\Constraints as Assert;

#[ORM\Entity]
#[ApiResource(
    operations: [
        new GetCollection(security: "is_granted('ROLE_TREASURER')"),
        new Get(security: "is_granted('ROLE_TREASURER')"),
    ],
    normalizationContext: ['groups' => ['payment_allocation:read']]
)]
class PaymentAllocation
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    #[Groups(['payment_allocation:read', 'movement:read', 'report:read'])]
    private ?int $id = null;

    #[ORM\ManyToOne(inversedBy: 'paymentAllocations')]
    #[ORM\JoinColumn(nullable: false, onDelete: 'CASCADE')]
    #[Assert\NotNull]
    #[Groups(['payment_allocation:read'])]
    private Movement $paymentMovement;

    #[ORM\ManyToOne(inversedBy: 'paymentAllocations')]
    #[ORM\JoinColumn(nullable: false, onDelete: 'CASCADE')]
    #[Assert\NotNull]
    #[Groups(['payment_allocation:read', 'report:read'])]
    private EventOccurrence $eventOccurrence;

    #[ORM\Column(type: 'decimal', precision: 12, scale: 2)]
    #[Assert\Positive]
    #[Groups(['payment_allocation:read', 'report:read'])]
    private string $amountAllocated;

    public function getId(): ?int
    {
        return $this->id;
    }

    public function getPaymentMovement(): Movement
    {
        return $this->paymentMovement;
    }

    public function setPaymentMovement(Movement $paymentMovement): self
    {
        $this->paymentMovement = $paymentMovement;

        return $this;
    }

    public function getEventOccurrence(): EventOccurrence
    {
        return $this->eventOccurrence;
    }

    public function setEventOccurrence(EventOccurrence $eventOccurrence): self
    {
        $this->eventOccurrence = $eventOccurrence;

        return $this;
    }

    public function getAmountAllocated(): string
    {
        return $this->amountAllocated;
    }

    public function setAmountAllocated(string $amountAllocated): self
    {
        $this->amountAllocated = $amountAllocated;

        return $this;
    }
}
