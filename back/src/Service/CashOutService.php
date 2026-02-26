<?php

declare(strict_types=1);

namespace App\Service;

use App\Entity\CashOutSourceBreakdown;
use App\Entity\ExceptionalEvent;
use App\Entity\Member;
use App\Entity\Movement;
use App\Entity\User;
use App\Enum\ExceptionalEventStatus;
use App\Enum\MovementType;
use App\Enum\SourceCategory;
use Doctrine\ORM\EntityManagerInterface;

class CashOutService
{
    public function __construct(private readonly EntityManagerInterface $entityManager)
    {
    }

    /**
     * @param array<int, array{sourceCategory: string, amountSource: string|int|float}> $breakdowns
     */
    public function createExceptionalCashOut(
        ExceptionalEvent $event,
        Member $beneficiary,
        string $amount,
        \DateTimeInterface $dateOperation,
        User $createdBy,
        array $breakdowns,
        bool $closeEvent,
        ?string $note = null,
    ): Movement {
        $cashOutAmount = (float) $amount;
        if ($cashOutAmount <= 0.0) {
            throw new \InvalidArgumentException('Cash-out amount must be positive.');
        }

        if ($event->getStatus() === ExceptionalEventStatus::CLOSED) {
            throw new \InvalidArgumentException('Exceptional event is already closed.');
        }

        if ($breakdowns === []) {
            throw new \InvalidArgumentException('Cash-out source breakdown is required.');
        }

        $totalBreakdown = 0.0;

        foreach ($breakdowns as $row) {
            if (!isset($row['sourceCategory'], $row['amountSource'])) {
                throw new \InvalidArgumentException('Each breakdown row must include sourceCategory and amountSource.');
            }

            $sourceCategory = SourceCategory::tryFrom((string) $row['sourceCategory']);
            if ($sourceCategory === null) {
                throw new \InvalidArgumentException('Invalid sourceCategory value in breakdown.');
            }

            $sourceAmount = (float) $row['amountSource'];
            if ($sourceAmount <= 0.0) {
                throw new \InvalidArgumentException('Breakdown amount must be positive.');
            }

            $totalBreakdown += $sourceAmount;
        }

        if (abs($totalBreakdown - $cashOutAmount) > 0.01) {
            throw new \InvalidArgumentException('Breakdown total must equal cash-out amount.');
        }

        $movement = (new Movement())
            ->setType(MovementType::EXIT)
            ->setAmount(number_format($cashOutAmount, 2, '.', ''))
            ->setDateOperation($dateOperation)
            ->setMember($beneficiary)
            ->setCreatedByUser($createdBy)
            ->setNote($note)
            ->setExceptionalEvent($event)
            ->setPeriod($event->getPeriod());

        $this->entityManager->persist($movement);

        foreach ($breakdowns as $row) {
            $breakdown = (new CashOutSourceBreakdown())
                ->setCashoutMovement($movement)
                ->setSourceCategory(SourceCategory::from((string) $row['sourceCategory']))
                ->setAmountSource(number_format((float) $row['amountSource'], 2, '.', ''));

            $movement->addCashOutSourceBreakdown($breakdown);
            $this->entityManager->persist($breakdown);
        }

        $event->setBeneficiaryMember($beneficiary);

        if ($closeEvent) {
            $event->setStatus(ExceptionalEventStatus::CLOSED);
        }

        $this->entityManager->flush();

        return $movement;
    }
}
