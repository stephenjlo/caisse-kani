<?php

declare(strict_types=1);

namespace App\Entity;

use ApiPlatform\Metadata\ApiResource;
use ApiPlatform\Metadata\Delete;
use ApiPlatform\Metadata\Get;
use ApiPlatform\Metadata\GetCollection;
use ApiPlatform\Metadata\Patch;
use ApiPlatform\Metadata\Post;
use App\Enum\MovementType;
use App\State\MovementProcessor;
use Doctrine\Common\Collections\ArrayCollection;
use Doctrine\Common\Collections\Collection;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Component\Serializer\Annotation\Groups;
use Symfony\Component\Validator\Constraints as Assert;
use Symfony\Component\Validator\Context\ExecutionContextInterface;

#[ORM\Entity]
#[ApiResource(
    operations: [
        new GetCollection(security: "is_granted('ROLE_MEMBER')"),
        new Get(security: "is_granted('ROLE_MEMBER')"),
        new Post(security: "is_granted('ROLE_TREASURER')", processor: MovementProcessor::class),
        new Patch(security: "is_granted('ROLE_TREASURER')", processor: MovementProcessor::class),
        new Delete(security: "is_granted('ROLE_ADMIN')"),
    ],
    normalizationContext: ['groups' => ['movement:read']],
    denormalizationContext: ['groups' => ['movement:write']]
)]
class Movement
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    #[Groups(['movement:read', 'payment_allocation:read', 'cashout_breakdown:read'])]
    private ?int $id = null;

    #[ORM\Column(enumType: MovementType::class)]
    #[Assert\NotNull]
    #[Groups(['movement:read', 'movement:write'])]
    private MovementType $type;

    #[ORM\Column(type: 'decimal', precision: 12, scale: 2)]
    #[Assert\Positive]
    #[Groups(['movement:read', 'movement:write', 'report:read'])]
    private string $amount;

    #[ORM\Column(type: 'date_immutable')]
    #[Assert\NotNull]
    #[Groups(['movement:read', 'movement:write'])]
    private \DateTimeInterface $dateOperation;

    #[ORM\ManyToOne(inversedBy: 'movements')]
    #[ORM\JoinColumn(nullable: true, onDelete: 'SET NULL')]
    #[Groups(['movement:read', 'movement:write', 'report:read'])]
    private ?Member $member = null;

    #[ORM\ManyToOne]
    #[ORM\JoinColumn(nullable: false)]
    #[Groups(['movement:read'])]
    private ?User $createdByUser = null;

    #[ORM\Column(type: 'text', nullable: true)]
    #[Groups(['movement:read', 'movement:write'])]
    private ?string $note = null;

    #[ORM\ManyToOne]
    #[ORM\JoinColumn(nullable: false)]
    #[Groups(['movement:read', 'movement:write'])]
    private ?Period $period = null;

    #[ORM\ManyToOne]
    #[ORM\JoinColumn(nullable: true, onDelete: 'SET NULL')]
    #[Groups(['movement:read', 'movement:write'])]
    private ?EventOccurrence $eventOccurrence = null;

    #[ORM\ManyToOne]
    #[ORM\JoinColumn(nullable: true, onDelete: 'SET NULL')]
    #[Groups(['movement:read', 'movement:write'])]
    private ?ExceptionalEvent $exceptionalEvent = null;

    #[ORM\ManyToOne]
    #[ORM\JoinColumn(nullable: true, onDelete: 'SET NULL')]
    #[Groups(['movement:read', 'movement:write'])]
    private ?Loan $loan = null;

    /** @var Collection<int, PaymentAllocation> */
    #[ORM\OneToMany(mappedBy: 'paymentMovement', targetEntity: PaymentAllocation::class, cascade: ['persist'])]
    #[Groups(['movement:read'])]
    private Collection $paymentAllocations;

    /** @var Collection<int, CashOutSourceBreakdown> */
    #[ORM\OneToMany(mappedBy: 'cashoutMovement', targetEntity: CashOutSourceBreakdown::class, cascade: ['persist'])]
    #[Groups(['movement:read'])]
    private Collection $cashOutSourceBreakdowns;

    #[ORM\Column]
    #[Groups(['movement:read'])]
    private \DateTimeImmutable $createdAt;

    public function __construct()
    {
        $this->paymentAllocations = new ArrayCollection();
        $this->cashOutSourceBreakdowns = new ArrayCollection();
        $this->createdAt = new \DateTimeImmutable();
    }

    #[Assert\Callback]
    public function validateReferences(ExecutionContextInterface $context): void
    {
        $referenceCount = 0;

        if ($this->eventOccurrence !== null) {
            ++$referenceCount;
        }

        if ($this->exceptionalEvent !== null) {
            ++$referenceCount;
        }

        if ($this->loan !== null) {
            ++$referenceCount;
        }

        if ($referenceCount !== 1) {
            $context->buildViolation('A movement must reference exactly one source: occurrence, exceptional event or loan.')
                ->atPath('eventOccurrence')
                ->addViolation();
        }
    }

    public function getId(): ?int
    {
        return $this->id;
    }

    public function getType(): MovementType
    {
        return $this->type;
    }

    public function setType(MovementType $type): self
    {
        $this->type = $type;

        return $this;
    }

    public function getAmount(): string
    {
        return $this->amount;
    }

    public function setAmount(string $amount): self
    {
        $this->amount = $amount;

        return $this;
    }

    public function getDateOperation(): \DateTimeInterface
    {
        return $this->dateOperation;
    }

    public function setDateOperation(\DateTimeInterface $dateOperation): self
    {
        $this->dateOperation = $dateOperation;

        return $this;
    }

    public function getMember(): ?Member
    {
        return $this->member;
    }

    public function setMember(?Member $member): self
    {
        $this->member = $member;

        return $this;
    }

    public function getCreatedByUser(): ?User
    {
        return $this->createdByUser;
    }

    public function setCreatedByUser(User $createdByUser): self
    {
        $this->createdByUser = $createdByUser;

        return $this;
    }

    public function getNote(): ?string
    {
        return $this->note;
    }

    public function setNote(?string $note): self
    {
        $this->note = $note;

        return $this;
    }

    public function getPeriod(): ?Period
    {
        return $this->period;
    }

    public function setPeriod(Period $period): self
    {
        $this->period = $period;

        return $this;
    }

    public function getEventOccurrence(): ?EventOccurrence
    {
        return $this->eventOccurrence;
    }

    public function setEventOccurrence(?EventOccurrence $eventOccurrence): self
    {
        $this->eventOccurrence = $eventOccurrence;

        return $this;
    }

    public function getExceptionalEvent(): ?ExceptionalEvent
    {
        return $this->exceptionalEvent;
    }

    public function setExceptionalEvent(?ExceptionalEvent $exceptionalEvent): self
    {
        $this->exceptionalEvent = $exceptionalEvent;

        return $this;
    }

    public function getLoan(): ?Loan
    {
        return $this->loan;
    }

    public function setLoan(?Loan $loan): self
    {
        $this->loan = $loan;

        return $this;
    }

    /** @return Collection<int, PaymentAllocation> */
    public function getPaymentAllocations(): Collection
    {
        return $this->paymentAllocations;
    }

    public function addPaymentAllocation(PaymentAllocation $allocation): self
    {
        if (!$this->paymentAllocations->contains($allocation)) {
            $this->paymentAllocations->add($allocation);
            $allocation->setPaymentMovement($this);
        }

        return $this;
    }

    /** @return Collection<int, CashOutSourceBreakdown> */
    public function getCashOutSourceBreakdowns(): Collection
    {
        return $this->cashOutSourceBreakdowns;
    }

    public function addCashOutSourceBreakdown(CashOutSourceBreakdown $breakdown): self
    {
        if (!$this->cashOutSourceBreakdowns->contains($breakdown)) {
            $this->cashOutSourceBreakdowns->add($breakdown);
            $breakdown->setCashoutMovement($this);
        }

        return $this;
    }

    public function getCreatedAt(): \DateTimeImmutable
    {
        return $this->createdAt;
    }

    public function setCreatedAt(\DateTimeImmutable $createdAt): self
    {
        $this->createdAt = $createdAt;

        return $this;
    }
}
