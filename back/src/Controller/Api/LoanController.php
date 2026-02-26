<?php

declare(strict_types=1);

namespace App\Controller\Api;

use App\Entity\Loan;
use App\Entity\Member;
use App\Entity\Period;
use App\Entity\User;
use App\Service\LoanService;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Annotation\Route;
use Symfony\Component\Security\Http\Attribute\IsGranted;

#[Route('/loans', name: 'loan_')]
class LoanController extends AbstractController
{
    public function __construct(
        private readonly EntityManagerInterface $entityManager,
        private readonly LoanService $loanService,
    ) {
    }

    #[Route('/request', name: 'request', methods: ['POST'])]
    #[IsGranted('ROLE_MEMBER')]
    public function requestLoan(Request $request): JsonResponse
    {
        $payload = $request->toArray();

        if ($this->isGranted('ROLE_TREASURER') && isset($payload['memberId'])) {
            $member = $this->entityManager->getRepository(Member::class)->find((int) $payload['memberId']);
        } else {
            $member = $this->getCurrentMember();
        }

        if (!$member instanceof Member) {
            return $this->json(['message' => 'Member not found.'], Response::HTTP_BAD_REQUEST);
        }

        try {
            $loan = $this->loanService->requestLoan($member, (string) ($payload['amountRequested'] ?? '0'));
        } catch (\Throwable $exception) {
            return $this->json(['message' => $exception->getMessage()], Response::HTTP_BAD_REQUEST);
        }

        return $this->json([
            'loanId' => $loan->getId(),
            'memberId' => $loan->getMember()->getId(),
            'status' => $loan->getStatus()->value,
            'amountRequested' => $loan->getAmountRequested(),
        ], Response::HTTP_CREATED);
    }

    #[Route('/{id}/approve', name: 'approve', requirements: ['id' => '\\d+'], methods: ['POST'])]
    #[IsGranted('ROLE_TREASURER')]
    public function approveLoan(int $id, Request $request): JsonResponse
    {
        $loan = $this->entityManager->getRepository(Loan::class)->find($id);
        if (!$loan instanceof Loan) {
            return $this->json(['message' => 'Loan not found.'], Response::HTTP_NOT_FOUND);
        }

        $payload = $request->toArray();

        try {
            $loan = $this->loanService->approveLoan(
                $loan,
                (bool) ($payload['approved'] ?? false),
                isset($payload['amountApproved']) ? (string) $payload['amountApproved'] : null,
            );
        } catch (\Throwable $exception) {
            return $this->json(['message' => $exception->getMessage()], Response::HTTP_BAD_REQUEST);
        }

        return $this->json([
            'loanId' => $loan->getId(),
            'status' => $loan->getStatus()->value,
            'amountApproved' => $loan->getAmountApproved(),
        ]);
    }

    #[Route('/{id}/disburse', name: 'disburse', requirements: ['id' => '\\d+'], methods: ['POST'])]
    #[IsGranted('ROLE_TREASURER')]
    public function disburseLoan(int $id, Request $request): JsonResponse
    {
        $loan = $this->entityManager->getRepository(Loan::class)->find($id);
        if (!$loan instanceof Loan) {
            return $this->json(['message' => 'Loan not found.'], Response::HTTP_NOT_FOUND);
        }

        $payload = $request->toArray();
        $period = $this->entityManager->getRepository(Period::class)->find((int) ($payload['periodId'] ?? 0));
        if (!$period instanceof Period) {
            return $this->json(['message' => 'Valid periodId is required.'], Response::HTTP_BAD_REQUEST);
        }

        $user = $this->getUser();
        if (!$user instanceof User) {
            return $this->json(['message' => 'Authenticated user is missing.'], Response::HTTP_UNAUTHORIZED);
        }

        try {
            $movement = $this->loanService->disburseLoan(
                loan: $loan,
                period: $period,
                dateOperation: new \DateTimeImmutable((string) ($payload['dateOperation'] ?? 'now')),
                createdBy: $user,
                note: isset($payload['note']) ? (string) $payload['note'] : null,
            );
        } catch (\Throwable $exception) {
            return $this->json(['message' => $exception->getMessage()], Response::HTTP_BAD_REQUEST);
        }

        return $this->json([
            'loanId' => $loan->getId(),
            'movementId' => $movement->getId(),
            'status' => $loan->getStatus()->value,
            'amount' => $movement->getAmount(),
        ], Response::HTTP_CREATED);
    }

    #[Route('/{id}/repay', name: 'repay', requirements: ['id' => '\\d+'], methods: ['POST'])]
    #[IsGranted('ROLE_MEMBER')]
    public function repayLoan(int $id, Request $request): JsonResponse
    {
        $loan = $this->entityManager->getRepository(Loan::class)->find($id);
        if (!$loan instanceof Loan) {
            return $this->json(['message' => 'Loan not found.'], Response::HTTP_NOT_FOUND);
        }

        if (!$this->isGranted('ROLE_TREASURER')) {
            $currentMember = $this->getCurrentMember();
            if ($loan->getMember()->getId() !== $currentMember->getId()) {
                return $this->json(['message' => 'You can only repay your own loan.'], Response::HTTP_FORBIDDEN);
            }
        }

        $payload = $request->toArray();
        $period = $this->entityManager->getRepository(Period::class)->find((int) ($payload['periodId'] ?? 0));
        if (!$period instanceof Period) {
            return $this->json(['message' => 'Valid periodId is required.'], Response::HTTP_BAD_REQUEST);
        }

        $user = $this->getUser();
        if (!$user instanceof User) {
            return $this->json(['message' => 'Authenticated user is missing.'], Response::HTTP_UNAUTHORIZED);
        }

        try {
            $movement = $this->loanService->repayLoan(
                loan: $loan,
                amount: (string) ($payload['amount'] ?? '0'),
                period: $period,
                dateOperation: new \DateTimeImmutable((string) ($payload['dateOperation'] ?? 'now')),
                createdBy: $user,
                note: isset($payload['note']) ? (string) $payload['note'] : null,
            );
        } catch (\Throwable $exception) {
            return $this->json(['message' => $exception->getMessage()], Response::HTTP_BAD_REQUEST);
        }

        return $this->json([
            'loanId' => $loan->getId(),
            'movementId' => $movement->getId(),
            'status' => $loan->getStatus()->value,
            'amount' => $movement->getAmount(),
        ], Response::HTTP_CREATED);
    }

    private function getCurrentMember(): Member
    {
        $user = $this->getUser();
        if (!$user instanceof User || $user->getMember() === null) {
            throw $this->createAccessDeniedException('No member profile associated with this account.');
        }

        return $user->getMember();
    }
}
