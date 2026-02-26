<?php

declare(strict_types=1);

namespace App\Entity;

use ApiPlatform\Metadata\ApiResource;
use ApiPlatform\Metadata\Get;
use ApiPlatform\Metadata\GetCollection;
use App\Enum\SourceCategory;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Component\Serializer\Annotation\Groups;
use Symfony\Component\Validator\Constraints as Assert;

#[ORM\Entity]
#[ApiResource(
    operations: [
        new GetCollection(security: "is_granted('ROLE_TREASURER')"),
        new Get(security: "is_granted('ROLE_TREASURER')"),
    ],
    normalizationContext: ['groups' => ['cashout_breakdown:read']]
)]
class CashOutSourceBreakdown
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    #[Groups(['cashout_breakdown:read', 'movement:read'])]
    private ?int $id = null;

    #[ORM\ManyToOne(inversedBy: 'cashOutSourceBreakdowns')]
    #[ORM\JoinColumn(nullable: false, onDelete: 'CASCADE')]
    #[Assert\NotNull]
    #[Groups(['cashout_breakdown:read'])]
    private Movement $cashoutMovement;

    #[ORM\Column(enumType: SourceCategory::class)]
    #[Assert\NotNull]
    #[Groups(['cashout_breakdown:read', 'movement:read'])]
    private SourceCategory $sourceCategory;

    #[ORM\Column(type: 'decimal', precision: 12, scale: 2)]
    #[Assert\Positive]
    #[Groups(['cashout_breakdown:read', 'movement:read'])]
    private string $amountSource;

    public function getId(): ?int
    {
        return $this->id;
    }

    public function getCashoutMovement(): Movement
    {
        return $this->cashoutMovement;
    }

    public function setCashoutMovement(Movement $cashoutMovement): self
    {
        $this->cashoutMovement = $cashoutMovement;

        return $this;
    }

    public function getSourceCategory(): SourceCategory
    {
        return $this->sourceCategory;
    }

    public function setSourceCategory(SourceCategory $sourceCategory): self
    {
        $this->sourceCategory = $sourceCategory;

        return $this;
    }

    public function getAmountSource(): string
    {
        return $this->amountSource;
    }

    public function setAmountSource(string $amountSource): self
    {
        $this->amountSource = $amountSource;

        return $this;
    }
}
