<?php

declare(strict_types=1);

namespace App\Entity;

use ApiPlatform\Metadata\ApiResource;
use ApiPlatform\Metadata\Delete;
use ApiPlatform\Metadata\Get;
use ApiPlatform\Metadata\GetCollection;
use ApiPlatform\Metadata\Patch;
use ApiPlatform\Metadata\Post;
use Doctrine\Common\Collections\ArrayCollection;
use Doctrine\Common\Collections\Collection;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Bridge\Doctrine\Validator\Constraints\UniqueEntity;
use Symfony\Component\Serializer\Annotation\Groups;
use Symfony\Component\Validator\Constraints as Assert;

#[ORM\Entity]
#[UniqueEntity(fields: ['user'])]
#[ApiResource(
    operations: [
        new GetCollection(security: "is_granted('ROLE_TREASURER')"),
        new Post(security: "is_granted('ROLE_TREASURER')"),
        new Get(security: "is_granted('ROLE_TREASURER') or object == user.getMember()"),
        new Patch(security: "is_granted('ROLE_TREASURER') or object == user.getMember()"),
        new Delete(security: "is_granted('ROLE_TREASURER')"),
    ],
    normalizationContext: ['groups' => ['member:read']],
    denormalizationContext: ['groups' => ['member:write']]
)]
class Member
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    #[Groups(['member:read', 'movement:read', 'loan:read', 'report:read', 'exceptional_event:read'])]
    private ?int $id = null;

    #[ORM\Column(length: 255)]
    #[Assert\NotBlank]
    #[Groups(['member:read', 'member:write', 'report:read', 'exceptional_event:read', 'movement:read', 'loan:read'])]
    private string $name;

    #[ORM\Column(length: 40, nullable: true)]
    #[Groups(['member:read', 'member:write'])]
    private ?string $phone = null;

    #[ORM\Column(length: 100, nullable: true)]
    #[Groups(['member:read', 'member:write'])]
    private ?string $quartier = null;

    #[ORM\Column(length: 255, nullable: true)]
    #[Groups(['member:read', 'member:write'])]
    private ?string $photo = null;

    #[ORM\Column(length: 30)]
    #[Groups(['member:read', 'member:write', 'report:read'])]
    private string $status = 'ACTIVE';

    #[ORM\OneToOne(inversedBy: 'member', targetEntity: User::class)]
    #[ORM\JoinColumn(nullable: false, onDelete: 'CASCADE')]
    #[Groups(['member:write'])]
    private User $user;

    /** @var Collection<int, Movement> */
    #[ORM\OneToMany(mappedBy: 'member', targetEntity: Movement::class)]
    private Collection $movements;

    /** @var Collection<int, Loan> */
    #[ORM\OneToMany(mappedBy: 'member', targetEntity: Loan::class)]
    private Collection $loans;

    /** @var Collection<int, ExceptionalEvent> */
    #[ORM\OneToMany(mappedBy: 'beneficiaryMember', targetEntity: ExceptionalEvent::class)]
    private Collection $beneficiaryEvents;

    public function __construct()
    {
        $this->movements = new ArrayCollection();
        $this->loans = new ArrayCollection();
        $this->beneficiaryEvents = new ArrayCollection();
    }

    public function getId(): ?int
    {
        return $this->id;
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

    public function getPhone(): ?string
    {
        return $this->phone;
    }

    public function setPhone(?string $phone): self
    {
        $this->phone = $phone;

        return $this;
    }

    public function getQuartier(): ?string
    {
        return $this->quartier;
    }

    public function setQuartier(?string $quartier): self
    {
        $this->quartier = $quartier;

        return $this;
    }

    public function getPhoto(): ?string
    {
        return $this->photo;
    }

    public function setPhoto(?string $photo): self
    {
        $this->photo = $photo;

        return $this;
    }

    public function getStatus(): string
    {
        return $this->status;
    }

    public function setStatus(string $status): self
    {
        $this->status = $status;

        return $this;
    }

    public function getUser(): User
    {
        return $this->user;
    }

    public function setUser(User $user): self
    {
        $this->user = $user;

        if ($user->getMember() !== $this) {
            $user->setMember($this);
        }

        return $this;
    }

    #[Groups(['member:read'])]
    public function getEmail(): ?string
    {
        return $this->user?->getEmail();
    }

    /** @return Collection<int, Movement> */
    public function getMovements(): Collection
    {
        return $this->movements;
    }

    /** @return Collection<int, Loan> */
    public function getLoans(): Collection
    {
        return $this->loans;
    }

    public function __toString(): string
    {
        return $this->name;
    }
}
