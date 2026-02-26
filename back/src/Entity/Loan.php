<?php

declare(strict_types=1);

namespace App\Entity;

use ApiPlatform\Metadata\ApiResource;
use ApiPlatform\Metadata\Get;
use ApiPlatform\Metadata\GetCollection;
use App\Enum\LoanStatus;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Component\Serializer\Annotation\Groups;
use Symfony\Component\Validator\Constraints as Assert;

#[ORM\Entity]
#[ApiResource(
    operations: [
        new GetCollection(security: "is_granted('ROLE_MEMBER')"),
        new Get(security: "is_granted('ROLE_MEMBER')"),
    ],
    normalizationContext: ['groups' => ['loan:read']]
)]
class Loan
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    #[Groups(['loan:read', 'movement:read'])]
    private ?int $id = null;

    #[ORM\ManyToOne(inversedBy: 'loans')]
    #[ORM\JoinColumn(nullable: false)]
    #[Assert\NotNull]
    #[Groups(['loan:read'])]
    private Member $member;

    #[ORM\Column(type: 'decimal', precision: 12, scale: 2)]
    #[Assert\Positive]
    #[Groups(['loan:read'])]
    private string $amountRequested;

    #[ORM\Column(type: 'decimal', precision: 12, scale: 2, nullable: true)]
    #[Groups(['loan:read'])]
    private ?string $amountApproved = null;

    #[ORM\Column(enumType: LoanStatus::class)]
    #[Groups(['loan:read'])]
    private LoanStatus $status = LoanStatus::REQUESTED;

    public function getId(): ?int
    {
        return $this->id;
    }

    public function getMember(): Member
    {
        return $this->member;
    }

    public function setMember(Member $member): self
    {
        $this->member = $member;

        return $this;
    }

    public function getAmountRequested(): string
    {
        return $this->amountRequested;
    }

    public function setAmountRequested(string $amountRequested): self
    {
        $this->amountRequested = $amountRequested;

        return $this;
    }

    public function getAmountApproved(): ?string
    {
        return $this->amountApproved;
    }

    public function setAmountApproved(?string $amountApproved): self
    {
        $this->amountApproved = $amountApproved;

        return $this;
    }

    public function getStatus(): LoanStatus
    {
        return $this->status;
    }

    public function setStatus(LoanStatus $status): self
    {
        $this->status = $status;

        return $this;
    }
}
