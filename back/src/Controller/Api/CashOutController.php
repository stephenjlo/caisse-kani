<?php

declare(strict_types=1);

namespace App\Controller\Api;

use App\Entity\ExceptionalEvent;
use App\Entity\Member;
use App\Entity\User;
use App\Service\CashOutService;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Annotation\Route;
use Symfony\Component\Security\Http\Attribute\IsGranted;

#[Route('/exceptional-events', name: 'exceptional_events_')]
class CashOutController extends AbstractController
{
    public function __construct(
        private readonly EntityManagerInterface $entityManager,
        private readonly CashOutService $cashOutService,
    ) {
    }

    #[Route('/{id}/cash-out', name: 'cash_out', requirements: ['id' => '\\d+'], methods: ['POST'])]
    #[IsGranted('ROLE_TREASURER')]
    public function createCashOut(int $id, Request $request): JsonResponse
    {
        $event = $this->entityManager->getRepository(ExceptionalEvent::class)->find($id);
        if (!$event instanceof ExceptionalEvent) {
            return $this->json(['message' => 'Exceptional event not found.'], Response::HTTP_NOT_FOUND);
        }

        $payload = $request->toArray();

        $beneficiaryMember = $this->entityManager->getRepository(Member::class)->find($payload['beneficiaryMemberId'] ?? null);
        if (!$beneficiaryMember instanceof Member) {
            return $this->json(['message' => 'Beneficiary member is required.'], Response::HTTP_BAD_REQUEST);
        }

        $authenticatedUser = $this->getUser();
        if (!$authenticatedUser instanceof User) {
            return $this->json(['message' => 'Authenticated user is missing.'], Response::HTTP_UNAUTHORIZED);
        }

        try {
            $movement = $this->cashOutService->createExceptionalCashOut(
                event: $event,
                beneficiary: $beneficiaryMember,
                amount: (string) ($payload['amount'] ?? '0'),
                dateOperation: new \DateTimeImmutable((string) ($payload['dateOperation'] ?? 'now')),
                createdBy: $authenticatedUser,
                breakdowns: $payload['breakdowns'] ?? [],
                closeEvent: (bool) ($payload['closeEvent'] ?? false),
                note: isset($payload['note']) ? (string) $payload['note'] : null,
            );
        } catch (\Throwable $exception) {
            return $this->json(['message' => $exception->getMessage()], Response::HTTP_BAD_REQUEST);
        }

        return $this->json([
            'movementId' => $movement->getId(),
            'eventId' => $event->getId(),
            'beneficiaryMemberId' => $beneficiaryMember->getId(),
            'amount' => $movement->getAmount(),
            'status' => $event->getStatus()->value,
        ], Response::HTTP_CREATED);
    }
}
