<?php

declare(strict_types=1);

namespace App\Entity;

use ApiPlatform\Metadata\ApiResource;
use ApiPlatform\Metadata\Delete;
use ApiPlatform\Metadata\Get;
use ApiPlatform\Metadata\GetCollection;
use ApiPlatform\Metadata\Patch;
use ApiPlatform\Metadata\Post;
use App\Enum\ExceptionalEventStatus;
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
    normalizationContext: ['groups' => ['exceptional_event:read']],
    denormalizationContext: ['groups' => ['exceptional_event:write']]
)]
class ExceptionalEvent
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    #[Groups(['exceptional_event:read', 'movement:read', 'report:read'])]
    private ?int $id = null;

    #[ORM\ManyToOne]
    #[ORM\JoinColumn(nullable: false)]
    #[Assert\NotNull]
    #[Groups(['exceptional_event:read', 'exceptional_event:write', 'movement:read'])]
    private Period $period;

    #[ORM\ManyToOne]
    #[ORM\JoinColumn(nullable: false)]
    #[Assert\NotNull]
    #[Groups(['exceptional_event:read', 'exceptional_event:write', 'movement:read'])]
    private EventCategory $category;

    #[ORM\Column(length: 255)]
    #[Assert\NotBlank]
    #[Groups(['exceptional_event:read', 'exceptional_event:write', 'report:read'])]
    private string $name;

    #[ORM\Column(type: 'decimal', precision: 12, scale: 2)]
    #[Assert\PositiveOrZero]
    #[Groups(['exceptional_event:read', 'exceptional_event:write', 'report:read'])]
    private string $expectedAmountPerMember = '0.00';

    #[ORM\ManyToOne(inversedBy: 'beneficiaryEvents')]
    #[ORM\JoinColumn(nullable: true, onDelete: 'SET NULL')]
    #[Groups(['exceptional_event:read', 'exceptional_event:write', 'report:read'])]
    private ?Member $beneficiaryMember = null;

    #[ORM\Column(enumType: ExceptionalEventStatus::class)]
    #[Groups(['exceptional_event:read', 'exceptional_event:write', 'report:read'])]
    private ExceptionalEventStatus $status = ExceptionalEventStatus::OPEN;

    public function getId(): ?int
    {
        return $this->id;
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

    public function getCategory(): EventCategory
    {
        return $this->category;
    }

    public function setCategory(EventCategory $category): self
    {
        $this->category = $category;

        return $this;
    }

    public function getName(): string
    {
        return $this->name;
    }

    public function setName(string $name): self
    {
        $this->name = $name;

        return $this;
    }

    public function getExpectedAmountPerMember(): string
    {
        return $this->expectedAmountPerMember;
    }

    public function setExpectedAmountPerMember(string $expectedAmountPerMember): self
    {
        $this->expectedAmountPerMember = $expectedAmountPerMember;

        return $this;
    }

    public function getBeneficiaryMember(): ?Member
    {
        return $this->beneficiaryMember;
    }

    public function setBeneficiaryMember(?Member $beneficiaryMember): self
    {
        $this->beneficiaryMember = $beneficiaryMember;

        return $this;
    }

    public function getStatus(): ExceptionalEventStatus
    {
        return $this->status;
    }

    public function setStatus(ExceptionalEventStatus $status): self
    {
        $this->status = $status;

        return $this;
    }

    public function __toString(): string
    {
        return $this->name;
    }
}
