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
    normalizationContext: ['groups' => ['event_category:read']],
    denormalizationContext: ['groups' => ['event_category:write']]
)]
class EventCategory
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    #[Groups(['event_category:read', 'event_series:read', 'exceptional_event:read'])]
    private ?int $id = null;

    #[ORM\Column(length: 40, unique: true)]
    #[Assert\NotBlank]
    #[Groups(['event_category:read', 'event_category:write', 'event_series:read', 'exceptional_event:read'])]
    private string $code;

    #[ORM\Column(length: 120)]
    #[Assert\NotBlank]
    #[Groups(['event_category:read', 'event_category:write'])]
    private string $label;

    #[ORM\Column]
    #[Groups(['event_category:read', 'event_category:write'])]
    private bool $active = true;

    public function getId(): ?int
    {
        return $this->id;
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

    public function getLabel(): string
    {
        return $this->label;
    }

    public function setLabel(string $label): self
    {
        $this->label = $label;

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
        return sprintf('%s - %s', $this->code, $this->label);
    }
}
