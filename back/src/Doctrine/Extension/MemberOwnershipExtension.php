<?php

declare(strict_types=1);

namespace App\Doctrine\Extension;

use ApiPlatform\Doctrine\Orm\Extension\QueryCollectionExtensionInterface;
use ApiPlatform\Doctrine\Orm\Extension\QueryItemExtensionInterface;
use ApiPlatform\Doctrine\Orm\Util\QueryNameGeneratorInterface;
use App\Entity\Loan;
use App\Entity\Movement;
use App\Entity\User;
use Doctrine\ORM\QueryBuilder;
use Symfony\Bundle\SecurityBundle\Security;

class MemberOwnershipExtension implements QueryCollectionExtensionInterface, QueryItemExtensionInterface
{
    public function __construct(private readonly Security $security)
    {
    }

    public function applyToCollection(
        QueryBuilder $queryBuilder,
        QueryNameGeneratorInterface $queryNameGenerator,
        string $resourceClass,
        ?\ApiPlatform\Metadata\Operation $operation = null,
        array $context = [],
    ): void {
        $this->addOwnershipFilter($queryBuilder, $resourceClass);
    }

    public function applyToItem(
        QueryBuilder $queryBuilder,
        QueryNameGeneratorInterface $queryNameGenerator,
        string $resourceClass,
        array $identifiers,
        ?\ApiPlatform\Metadata\Operation $operation = null,
        array $context = [],
    ): void {
        $this->addOwnershipFilter($queryBuilder, $resourceClass);
    }

    private function addOwnershipFilter(QueryBuilder $queryBuilder, string $resourceClass): void
    {
        if (!in_array($resourceClass, [Movement::class, Loan::class], true)) {
            return;
        }

        if ($this->security->isGranted('ROLE_TREASURER')) {
            return;
        }

        $user = $this->security->getUser();
        if (!$user instanceof User || $user->getMember() === null) {
            $queryBuilder->andWhere('1 = 0');

            return;
        }

        $rootAlias = $queryBuilder->getRootAliases()[0];

        $queryBuilder
            ->andWhere(sprintf('%s.member = :currentMember', $rootAlias))
            ->setParameter('currentMember', $user->getMember());
    }
}
