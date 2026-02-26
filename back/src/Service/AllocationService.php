<?php

declare(strict_types=1);

namespace App\Service;

use App\Entity\EventOccurrence;
use App\Entity\Member;
use App\Entity\Movement;
use App\Entity\PaymentAllocation;
use App\Enum\OccurrenceStatus;
use Doctrine\ORM\EntityManagerInterface;

class AllocationService
{
    public function __construct(private readonly EntityManagerInterface $entityManager)
    {
    }

    /**
     * @return list<PaymentAllocation>
     */
    public function allocateOrdinaryPayment(Movement $paymentMovement): array
    {
        if ($paymentMovement->getMember() === null || $paymentMovement->getEventOccurrence() === null) {
            return [];
        }

        $categoryCode = $paymentMovement->getEventOccurrence()->getSeries()->getCategory()->getCode();
        if ($categoryCode !== 'ORDINARY') {
            return [];
        }

        $remainingAmount = (float) $paymentMovement->getAmount();
        if ($remainingAmount <= 0.0) {
            return [];
        }

        $member = $paymentMovement->getMember();
        $limitDate = $paymentMovement->getEventOccurrence()->getDateOccurrence();

        $occurrences = $this->entityManager->createQueryBuilder()
            ->select('occurrence', 'series', 'category')
            ->from(EventOccurrence::class, 'occurrence')
            ->innerJoin('occurrence.series', 'series')
            ->innerJoin('series.category', 'category')
            ->where('category.code = :ordinary')
            ->andWhere('occurrence.dateOccurrence <= :limitDate')
            ->andWhere('occurrence.status != :cancelled')
            ->setParameter('ordinary', 'ORDINARY')
            ->setParameter('limitDate', $limitDate)
            ->setParameter('cancelled', OccurrenceStatus::CANCELLED)
            ->orderBy('occurrence.dateOccurrence', 'ASC')
            ->getQuery()
            ->getResult();

        $createdAllocations = [];

        foreach ($occurrences as $occurrence) {
            $expectedAmount = (float) $occurrence->getSeries()->getAmountPerOccurrence();
            if ($expectedAmount <= 0.0) {
                continue;
            }

            $alreadyAllocated = $this->getAllocatedAmountForMemberAndOccurrence($member, $occurrence);
            $outstanding = max(0.0, $expectedAmount - $alreadyAllocated);

            if ($outstanding <= 0.0) {
                continue;
            }

            $allocationAmount = min($remainingAmount, $outstanding);
            if ($allocationAmount <= 0.0) {
                break;
            }

            $allocation = (new PaymentAllocation())
                ->setPaymentMovement($paymentMovement)
                ->setEventOccurrence($occurrence)
                ->setAmountAllocated(number_format($allocationAmount, 2, '.', ''));

            $paymentMovement->addPaymentAllocation($allocation);
            $this->entityManager->persist($allocation);

            $createdAllocations[] = $allocation;
            $remainingAmount -= $allocationAmount;

            if ($remainingAmount <= 0.0) {
                break;
            }
        }

        return $createdAllocations;
    }

    private function getAllocatedAmountForMemberAndOccurrence(Member $member, EventOccurrence $occurrence): float
    {
        $raw = $this->entityManager->createQueryBuilder()
            ->select('COALESCE(SUM(allocation.amountAllocated), 0)')
            ->from(PaymentAllocation::class, 'allocation')
            ->innerJoin('allocation.paymentMovement', 'paymentMovement')
            ->where('allocation.eventOccurrence = :occurrence')
            ->andWhere('paymentMovement.member = :member')
            ->setParameter('occurrence', $occurrence)
            ->setParameter('member', $member)
            ->getQuery()
            ->getSingleScalarResult();

        return (float) $raw;
    }
}
