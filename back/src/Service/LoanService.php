<?php

declare(strict_types=1);

namespace App\Service;

use App\Entity\Loan;
use App\Entity\Member;
use App\Entity\Movement;
use App\Entity\Period;
use App\Entity\User;
use App\Enum\LoanStatus;
use App\Enum\MovementType;
use Doctrine\ORM\EntityManagerInterface;

class LoanService
{
    public function __construct(private readonly EntityManagerInterface $entityManager)
    {
    }

    public function requestLoan(Member $member, string $amountRequested): Loan
    {
        if ((float) $amountRequested <= 0.0) {
            throw new \InvalidArgumentException('Loan amount requested must be positive.');
        }

        $loan = (new Loan())
            ->setMember($member)
            ->setAmountRequested(number_format((float) $amountRequested, 2, '.', ''))
            ->setStatus(LoanStatus::REQUESTED);

        $this->entityManager->persist($loan);
        $this->entityManager->flush();

        return $loan;
    }

    public function approveLoan(Loan $loan, bool $approved, ?string $amountApproved = null): Loan
    {
        if (!$approved) {
            $loan
                ->setStatus(LoanStatus::REJECTED)
                ->setAmountApproved(null);

            $this->entityManager->flush();

            return $loan;
        }

        $approvedAmount = (float) ($amountApproved ?? $loan->getAmountRequested());
        if ($approvedAmount <= 0.0) {
            throw new \InvalidArgumentException('Approved loan amount must be positive.');
        }

        $loan
            ->setAmountApproved(number_format($approvedAmount, 2, '.', ''))
            ->setStatus(LoanStatus::APPROVED);

        $this->entityManager->flush();

        return $loan;
    }

    public function disburseLoan(Loan $loan, Period $period, \DateTimeInterface $dateOperation, User $createdBy, ?string $note = null): Movement
    {
        if ($loan->getStatus() !== LoanStatus::APPROVED) {
            throw new \InvalidArgumentException('Loan must be approved before disbursement.');
        }

        $approvedAmount = (float) ($loan->getAmountApproved() ?? 0.0);
        if ($approvedAmount <= 0.0) {
            throw new \InvalidArgumentException('Approved amount is missing for this loan.');
        }

        $movement = (new Movement())
            ->setType(MovementType::EXIT)
            ->setAmount(number_format($approvedAmount, 2, '.', ''))
            ->setDateOperation($dateOperation)
            ->setMember($loan->getMember())
            ->setCreatedByUser($createdBy)
            ->setPeriod($period)
            ->setLoan($loan)
            ->setNote($note ?? 'Loan disbursement');

        $loan->setStatus(LoanStatus::DISBURSED);

        $this->entityManager->persist($movement);
        $this->entityManager->flush();

        return $movement;
    }

    public function repayLoan(
        Loan $loan,
        string $amount,
        Period $period,
        \DateTimeInterface $dateOperation,
        User $createdBy,
        ?string $note = null,
    ): Movement {
        $value = (float) $amount;
        if ($value <= 0.0) {
            throw new \InvalidArgumentException('Repayment amount must be positive.');
        }

        if (!in_array($loan->getStatus(), [LoanStatus::DISBURSED, LoanStatus::CLOSED], true)) {
            throw new \InvalidArgumentException('Loan is not in a repayable status.');
        }

        $movement = (new Movement())
            ->setType(MovementType::ENTRY)
            ->setAmount(number_format($value, 2, '.', ''))
            ->setDateOperation($dateOperation)
            ->setMember($loan->getMember())
            ->setCreatedByUser($createdBy)
            ->setPeriod($period)
            ->setLoan($loan)
            ->setNote($note ?? 'Loan repayment');

        $this->entityManager->persist($movement);

        $repaidAfterThisPayment = $this->getRepaidAmount($loan) + $value;
        $approvedAmount = (float) ($loan->getAmountApproved() ?? 0.0);

        if ($approvedAmount > 0.0 && $repaidAfterThisPayment + 0.01 >= $approvedAmount) {
            $loan->setStatus(LoanStatus::CLOSED);
        }

        $this->entityManager->flush();

        return $movement;
    }

    public function getRepaidAmount(Loan $loan): float
    {
        $raw = $this->entityManager->createQueryBuilder()
            ->select('COALESCE(SUM(movement.amount), 0)')
            ->from(Movement::class, 'movement')
            ->where('movement.loan = :loan')
            ->andWhere('movement.type = :entry')
            ->setParameter('loan', $loan)
            ->setParameter('entry', MovementType::ENTRY)
            ->getQuery()
            ->getSingleScalarResult();

        return (float) $raw;
    }
}
