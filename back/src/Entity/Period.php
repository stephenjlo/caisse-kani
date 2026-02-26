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
use Symfony\Bridge\Doctrine\Validator\Constraints\UniqueEntity;
use Symfony\Component\Serializer\Annotation\Groups;
use Symfony\Component\Validator\Constraints as Assert;

#[ORM\Entity]
#[UniqueEntity(fields: ['code'])]
#[ApiResource(
    operations: [
        new GetCollection(security: "is_granted('ROLE_TREASURER')"),
        new Post(security: "is_granted('ROLE_TREASURER')"),
        new Get(security: "is_granted('ROLE_TREASURER')"),
        new Patch(security: "is_granted('ROLE_TREASURER')"),
        new Delete(security: "is_granted('ROLE_ADMIN')"),
    ],
    normalizationContext: ['groups' => ['period:read']],
    denormalizationContext: ['groups' => ['period:write']]
)]
class Period
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    #[Groups(['period:read', 'event_occurrence:read', 'exceptional_event:read', 'movement:read'])]
    private ?int $id = null;

    #[ORM\ManyToOne]
    #[ORM\JoinColumn(nullable: false)]
    #[Assert\NotNull]
    #[Groups(['period:read', 'period:write', 'event_occurrence:read', 'exceptional_event:read', 'movement:read'])]
    private PeriodType $type;

    #[ORM\Column(type: 'date_immutable')]
    #[Assert\NotNull]
    #[Groups(['period:read', 'period:write'])]
    private \DateTimeInterface $dateStart;

    #[ORM\Column(type: 'date_immutable')]
    #[Assert\NotNull]
    #[Groups(['period:read', 'period:write'])]
    private \DateTimeInterface $dateEnd;

    #[ORM\Column(length: 40, unique: true)]
    #[Assert\NotBlank]
    #[Groups(['period:read', 'period:write', 'event_occurrence:read', 'exceptional_event:read', 'movement:read'])]
    private string $code;

    #[ORM\Column(length: 30)]
    #[Groups(['period:read', 'period:write'])]
    private string $status = 'OPEN';

    public function getId(): ?int
    {
        return $this->id;
    }

    public function getType(): PeriodType
    {
        return $this->type;
    }

    public function setType(PeriodType $type): self
    {
        $this->type = $type;

        return $this;
    }

    public function getDateStart(): \DateTimeInterface
    {
        return $this->dateStart;
    }

    public function setDateStart(\DateTimeInterface $dateStart): self
    {
        $this->dateStart = $dateStart;

        return $this;
    }

    public function getDateEnd(): \DateTimeInterface
    {
        return $this->dateEnd;
    }

    public function setDateEnd(\DateTimeInterface $dateEnd): self
    {
        $this->dateEnd = $dateEnd;

        return $this;
    }

    public function getCode(): string
    {
        return $this->code;
    }

    public function setCode(string $code): self
    {
        $this->code = strtoupper($code);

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

    public function __toString(): string
    {
        return $this->code;
    }
}
