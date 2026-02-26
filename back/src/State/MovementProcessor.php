<?php

declare(strict_types=1);

namespace App\State;

use ApiPlatform\Metadata\Operation;
use ApiPlatform\Metadata\Post;
use ApiPlatform\State\ProcessorInterface;
use App\Entity\Movement;
use App\Entity\User;
use App\Enum\MovementType;
use App\Service\AllocationService;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\SecurityBundle\Security;

class MovementProcessor implements ProcessorInterface
{
    public function __construct(
        private readonly EntityManagerInterface $entityManager,
        private readonly AllocationService $allocationService,
        private readonly Security $security,
    ) {
    }

    public function process(mixed $data, Operation $operation, array $uriVariables = [], array $context = []): mixed
    {
        if (!$data instanceof Movement) {
            return $data;
        }

        if ($data->getEventOccurrence() !== null) {
            $data->setPeriod($data->getEventOccurrence()->getPeriod());
        }

        if ($data->getExceptionalEvent() !== null) {
            $data->setPeriod($data->getExceptionalEvent()->getPeriod());
        }

        if ($data->getLoan() !== null && $data->getPeriod() === null) {
            throw new \InvalidArgumentException('Loan movements must include a period.');
        }

        if ($data->getCreatedByUser() === null) {
            $authenticatedUser = $this->security->getUser();
            if (!$authenticatedUser instanceof User) {
                throw new \RuntimeException('Unable to resolve the authenticated user.');
            }

            $data->setCreatedByUser($authenticatedUser);
        }

        $this->entityManager->persist($data);

        if ($operation instanceof Post && $this->mustAllocateOrdinaryPayment($data)) {
            $this->allocationService->allocateOrdinaryPayment($data);
        }

        $this->entityManager->flush();

        return $data;
    }

    private function mustAllocateOrdinaryPayment(Movement $movement): bool
    {
        return $movement->getType() === MovementType::ENTRY
            && $movement->getEventOccurrence() !== null
            && $movement->getMember() !== null
            && $movement->getEventOccurrence()->getSeries()->getCategory()->getCode() === 'ORDINARY';
    }
}
