<?php

declare(strict_types=1);

namespace App\Controller\Api;

use App\Entity\EventOccurrence;
use App\Entity\ExceptionalEvent;
use App\Entity\Member;
use App\Entity\PaymentAllocation;
use App\Entity\Movement;
use App\Entity\User;
use App\Enum\MovementType;
use App\Service\BalanceService;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Annotation\Route;
use Symfony\Component\Security\Http\Attribute\IsGranted;

#[Route('/reports', name: 'report_')]
#[IsGranted('ROLE_MEMBER')]
class ReportController extends AbstractController
{
    public function __construct(
        private readonly EntityManagerInterface $entityManager,
        private readonly BalanceService $balanceService,
    ) {
    }

    #[Route('/balance/global', name: 'balance_global', methods: ['GET'])]
    public function globalBalance(): JsonResponse
    {
        if ($this->isGranted('ROLE_TREASURER')) {
            return $this->json($this->balanceService->getGlobalBalance());
        }

        $member = $this->getCurrentMember();

        return $this->json($this->balanceService->getGlobalBalance($member));
    }

    #[Route('/balance/category', name: 'balance_category', methods: ['GET'])]
    public function categoryBalance(): JsonResponse
    {
        if ($this->isGranted('ROLE_TREASURER')) {
            return $this->json($this->balanceService->getCategoryBalances());
        }

        $member = $this->getCurrentMember();

        return $this->json($this->balanceService->getCategoryBalances($member));
    }

    #[Route('/balance/member/{id}', name: 'balance_member', requirements: ['id' => '\\d+'], methods: ['GET'])]
    public function memberBalance(int $id): JsonResponse
    {
        $targetMember = $this->entityManager->getRepository(Member::class)->find($id);
        if (!$targetMember instanceof Member) {
            return $this->json(['message' => 'Member not found.'], Response::HTTP_NOT_FOUND);
        }

        if (!$this->isGranted('ROLE_TREASURER')) {
            $currentMember = $this->getCurrentMember();
            if ($currentMember->getId() !== $targetMember->getId()) {
                return $this->json(['message' => 'You can only access your own balance.'], Response::HTTP_FORBIDDEN);
            }
        }

        return $this->json($this->balanceService->getMemberBalance($targetMember));
    }

    #[Route('/status/occurrence/{occurrenceId}', name: 'status_occurrence', requirements: ['occurrenceId' => '\\d+'], methods: ['GET'])]
    public function occurrenceStatus(int $occurrenceId): JsonResponse
    {
        $occurrence = $this->entityManager->getRepository(EventOccurrence::class)->find($occurrenceId);
        if (!$occurrence instanceof EventOccurrence) {
            return $this->json(['message' => 'Occurrence not found.'], Response::HTTP_NOT_FOUND);
        }

        $members = $this->isGranted('ROLE_TREASURER')
            ? $this->entityManager->getRepository(Member::class)->findBy(['status' => 'ACTIVE'])
            : [$this->getCurrentMember()];

        $expectedPerMember = (float) $occurrence->getSeries()->getAmountPerOccurrence();
        $rows = [];
        $totalPaid = 0.0;

        foreach ($members as $member) {
            if (!$member instanceof Member) {
                continue;
            }

            $paid = $this->getAllocatedAmount($occurrence, $member);
            $totalPaid += $paid;

            $rows[] = [
                'memberId' => $member->getId(),
                'memberName' => $member->getName(),
                'expectedAmount' => number_format($expectedPerMember, 2, '.', ''),
                'paidAmount' => number_format($paid, 2, '.', ''),
                'dueAmount' => number_format(max(0.0, $expectedPerMember - $paid), 2, '.', ''),
                'aJour' => $paid + 0.01 >= $expectedPerMember,
            ];
        }

        $expectedTotal = $expectedPerMember * count($rows);

        return $this->json([
            'occurrenceId' => $occurrence->getId(),
            'dateOccurrence' => $occurrence->getDateOccurrence()->format('Y-m-d'),
            'eventBalance' => $this->balanceService->getOccurrenceBalance($occurrence),
            'expectedPerMember' => number_format($expectedPerMember, 2, '.', ''),
            'expectedTotal' => number_format($expectedTotal, 2, '.', ''),
            'paidTotal' => number_format($totalPaid, 2, '.', ''),
            'dueTotal' => number_format(max(0.0, $expectedTotal - $totalPaid), 2, '.', ''),
            'members' => $rows,
        ]);
    }

    #[Route('/status/exceptional-event/{eventId}', name: 'status_exceptional_event', requirements: ['eventId' => '\\d+'], methods: ['GET'])]
    public function exceptionalEventStatus(int $eventId): JsonResponse
    {
        $event = $this->entityManager->getRepository(ExceptionalEvent::class)->find($eventId);
        if (!$event instanceof ExceptionalEvent) {
            return $this->json(['message' => 'Exceptional event not found.'], Response::HTTP_NOT_FOUND);
        }

        $members = $this->isGranted('ROLE_TREASURER')
            ? $this->entityManager->getRepository(Member::class)->findBy(['status' => 'ACTIVE'])
            : [$this->getCurrentMember()];

        $expectedPerMember = (float) $event->getExpectedAmountPerMember();
        $rows = [];
        $totalPaid = 0.0;
        $totalDue = 0.0;
        $totalCredit = 0.0;

        foreach ($members as $member) {
            if (!$member instanceof Member) {
                continue;
            }

            $paid = $this->getExceptionalEventPaidAmount($event, $member);
            $due = max(0.0, $expectedPerMember - $paid);
            $credit = max(0.0, $paid - $expectedPerMember);

            $totalPaid += $paid;
            $totalDue += $due;
            $totalCredit += $credit;

            $rows[] = [
                'memberId' => $member->getId(),
                'memberName' => $member->getName(),
                'expectedAmount' => number_format($expectedPerMember, 2, '.', ''),
                'paidAmount' => number_format($paid, 2, '.', ''),
                'dueAmount' => number_format($due, 2, '.', ''),
                'creditAmount' => number_format($credit, 2, '.', ''),
            ];
        }

        $expectedTotal = $expectedPerMember * count($rows);

        return $this->json([
            'eventId' => $event->getId(),
            'eventName' => $event->getName(),
            'status' => $event->getStatus()->value,
            'eventBalance' => $this->balanceService->getExceptionalEventBalance($event),
            'expectedPerMember' => number_format($expectedPerMember, 2, '.', ''),
            'expectedTotal' => number_format($expectedTotal, 2, '.', ''),
            'paidTotal' => number_format($totalPaid, 2, '.', ''),
            'dueTotal' => number_format($totalDue, 2, '.', ''),
            'creditTotal' => number_format($totalCredit, 2, '.', ''),
            'members' => $rows,
        ]);
    }

    private function getCurrentMember(): Member
    {
        $user = $this->getUser();
        if (!$user instanceof User || $user->getMember() === null) {
            throw $this->createAccessDeniedException('No member profile associated with this account.');
        }

        return $user->getMember();
    }

    private function getAllocatedAmount(EventOccurrence $occurrence, Member $member): float
    {
        return (float) $this->entityManager->createQueryBuilder()
            ->select('COALESCE(SUM(allocation.amountAllocated), 0)')
            ->from(PaymentAllocation::class, 'allocation')
            ->innerJoin('allocation.paymentMovement', 'movement')
            ->where('allocation.eventOccurrence = :occurrence')
            ->andWhere('movement.member = :member')
            ->setParameter('occurrence', $occurrence)
            ->setParameter('member', $member)
            ->getQuery()
            ->getSingleScalarResult();
    }

    private function getExceptionalEventPaidAmount(ExceptionalEvent $event, Member $member): float
    {
        return (float) $this->entityManager->createQueryBuilder()
            ->select('COALESCE(SUM(movement.amount), 0)')
            ->from(Movement::class, 'movement')
            ->where('movement.exceptionalEvent = :event')
            ->andWhere('movement.member = :member')
            ->andWhere('movement.type = :entry')
            ->setParameter('event', $event)
            ->setParameter('member', $member)
            ->setParameter('entry', MovementType::ENTRY)
            ->getQuery()
            ->getSingleScalarResult();
    }
}
