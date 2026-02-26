<?php

declare(strict_types=1);

namespace App\Service;

use App\Entity\EventOccurrence;
use App\Entity\ExceptionalEvent;
use App\Entity\Member;
use App\Entity\Movement;
use App\Enum\MovementType;
use Doctrine\ORM\EntityManagerInterface;

class BalanceService
{
    public function __construct(private readonly EntityManagerInterface $entityManager)
    {
    }

    /**
     * @return array{entries: string, exits: string, balance: string}
     */
    public function getGlobalBalance(?Member $member = null): array
    {
        return $this->computeBalance($member, null, null);
    }

    /**
     * @return array<string, array{entries: string, exits: string, balance: string}>
     */
    public function getCategoryBalances(?Member $member = null): array
    {
        return [
            'ORDINARY' => $this->computeBalance($member, 'ORDINARY', null),
            'EXCEPTIONAL' => $this->computeBalance($member, 'EXCEPTIONAL', null),
            'LOAN' => $this->computeBalance($member, null, true),
        ];
    }

    /**
     * @return array{entries: string, exits: string, balance: string}
     */
    public function getMemberBalance(Member $member): array
    {
        return $this->computeBalance($member, null, null);
    }

    /**
     * @return array{entries: string, exits: string, balance: string}
     */
    public function getOccurrenceBalance(EventOccurrence $occurrence): array
    {
        $queryBuilder = $this->entityManager->createQueryBuilder()
            ->select('movement.type AS movementType', 'COALESCE(SUM(movement.amount), 0) AS total')
            ->from(Movement::class, 'movement')
            ->where('movement.eventOccurrence = :occurrence')
            ->setParameter('occurrence', $occurrence)
            ->groupBy('movement.type');

        return $this->buildBalanceFromRows($queryBuilder->getQuery()->getArrayResult());
    }

    /**
     * @return array{entries: string, exits: string, balance: string}
     */
    public function getExceptionalEventBalance(ExceptionalEvent $event): array
    {
        $queryBuilder = $this->entityManager->createQueryBuilder()
            ->select('movement.type AS movementType', 'COALESCE(SUM(movement.amount), 0) AS total')
            ->from(Movement::class, 'movement')
            ->where('movement.exceptionalEvent = :event')
            ->setParameter('event', $event)
            ->groupBy('movement.type');

        return $this->buildBalanceFromRows($queryBuilder->getQuery()->getArrayResult());
    }

    /**
     * @return array{entries: string, exits: string, balance: string}
     */
    private function computeBalance(?Member $member, ?string $eventCategoryCode, ?bool $loanOnly): array
    {
        $queryBuilder = $this->entityManager->createQueryBuilder()
            ->select('movement.type AS movementType', 'COALESCE(SUM(movement.amount), 0) AS total')
            ->from(Movement::class, 'movement')
            ->groupBy('movement.type');

        if ($member !== null) {
            $queryBuilder
                ->andWhere('movement.member = :member')
                ->setParameter('member', $member);
        }

        if ($eventCategoryCode !== null) {
            if ($eventCategoryCode === 'ORDINARY') {
                $queryBuilder
                    ->innerJoin('movement.eventOccurrence', 'occurrence')
                    ->innerJoin('occurrence.series', 'series')
                    ->innerJoin('series.category', 'category')
                    ->andWhere('category.code = :categoryCode')
                    ->setParameter('categoryCode', $eventCategoryCode);
            } else {
                $queryBuilder
                    ->innerJoin('movement.exceptionalEvent', 'exceptionalEvent')
                    ->innerJoin('exceptionalEvent.category', 'category')
                    ->andWhere('category.code = :categoryCode')
                    ->setParameter('categoryCode', $eventCategoryCode);
            }
        }

        if ($loanOnly === true) {
            $queryBuilder->andWhere('movement.loan IS NOT NULL');
        }

        return $this->buildBalanceFromRows($queryBuilder->getQuery()->getArrayResult());
    }

    /**
     * @param array<int, array{movementType: mixed, total: numeric-string}> $rows
     *
     * @return array{entries: string, exits: string, balance: string}
     */
    private function buildBalanceFromRows(array $rows): array
    {
        $entries = 0.0;
        $exits = 0.0;

        foreach ($rows as $row) {
            $type = $row['movementType'];
            $value = (float) $row['total'];

            if ($type === MovementType::ENTRY->value || $type === MovementType::ENTRY) {
                $entries = $value;
            }

            if ($type === MovementType::EXIT->value || $type === MovementType::EXIT) {
                $exits = $value;
            }
        }

        return [
            'entries' => number_format($entries, 2, '.', ''),
            'exits' => number_format($exits, 2, '.', ''),
            'balance' => number_format($entries - $exits, 2, '.', ''),
        ];
    }
}
