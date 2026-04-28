<?php

declare(strict_types=1);

namespace App\DataFixtures;

use App\Entity\CashOutSourceBreakdown;
use App\Entity\EventCategory;
use App\Entity\EventOccurrence;
use App\Entity\EventSeries;
use App\Entity\ExceptionalEvent;
use App\Entity\Loan;
use App\Entity\Member;
use App\Entity\Movement;
use App\Entity\PaymentAllocation;
use App\Entity\Period;
use App\Entity\PeriodType;
use App\Entity\User;
use App\Enum\ExceptionalEventStatus;
use App\Enum\LoanStatus;
use App\Enum\MovementType;
use App\Enum\OccurrenceStatus;
use App\Enum\SourceCategory;
use Doctrine\Bundle\FixturesBundle\Fixture;
use Doctrine\Persistence\ObjectManager;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;

class AppFixtures extends Fixture
{
    private const DEFAULT_PASSWORD = 'password';

    public function __construct(private readonly UserPasswordHasherInterface $passwordHasher)
    {
    }

    public function load(ObjectManager $manager): void
    {
        $categories = $this->createCategories($manager);
        $periodType = $this->createPeriodType($manager);
        $periods = $this->createPeriods($manager, $periodType);
        $profiles = $this->createUsersAndMembers($manager);

        $series = $this->createOrdinarySeries($manager, $categories['ordinary']);
        $occurrences = $this->createOccurrences($manager, $series, $periods);
        $events = $this->createExceptionalEvents($manager, $categories['exceptional'], $periods);

        $this->createOrdinaryMovements($manager, $profiles, $periods, $occurrences);
        $this->createExceptionalMovements($manager, $profiles, $events);
        $this->createLoanData($manager, $profiles, $periods);

        $manager->flush();
    }

    /**
     * @return array{0: User, 1: Member}
     */
    private function createUserWithMember(
        string $email,
        string $role,
        string $name,
        string $phone,
        string $quartier,
    ): array {
        $user = (new User())
            ->setEmail($email)
            ->setRoles([$role]);

        $user->setPassword($this->passwordHasher->hashPassword($user, self::DEFAULT_PASSWORD));

        $member = (new Member())
            ->setName($name)
            ->setPhone($phone)
            ->setQuartier($quartier)
            ->setStatus('ACTIVE')
            ->setUser($user);

        return [$user, $member];
    }

    /**
     * @return array{ordinary: EventCategory, exceptional: EventCategory}
     */
    private function createCategories(ObjectManager $manager): array
    {
        $ordinaryCategory = (new EventCategory())
            ->setCode('ORDINARY')
            ->setLabel('Cotisation ordinaire')
            ->setActive(true);

        $exceptionalCategory = (new EventCategory())
            ->setCode('EXCEPTIONAL')
            ->setLabel('Contribution exceptionnelle')
            ->setActive(true);

        $manager->persist($ordinaryCategory);
        $manager->persist($exceptionalCategory);

        return [
            'ordinary' => $ordinaryCategory,
            'exceptional' => $exceptionalCategory,
        ];
    }

    private function createPeriodType(ObjectManager $manager): PeriodType
    {
        $periodType = (new PeriodType())
            ->setCode('MONTH')
            ->setLabel('Période mensuelle')
            ->setActive(true);

        $manager->persist($periodType);

        return $periodType;
    }

    /**
     * @return array{m01: Period, m02: Period, m03: Period}
     */
    private function createPeriods(ObjectManager $manager, PeriodType $periodType): array
    {
        $periodM01 = (new Period())
            ->setType($periodType)
            ->setCode('2026M01')
            ->setDateStart(new \DateTimeImmutable('2026-01-01'))
            ->setDateEnd(new \DateTimeImmutable('2026-01-31'))
            ->setStatus('CLOSED');

        $periodM02 = (new Period())
            ->setType($periodType)
            ->setCode('2026M02')
            ->setDateStart(new \DateTimeImmutable('2026-02-01'))
            ->setDateEnd(new \DateTimeImmutable('2026-02-28'))
            ->setStatus('OPEN');

        $periodM03 = (new Period())
            ->setType($periodType)
            ->setCode('2026M03')
            ->setDateStart(new \DateTimeImmutable('2026-03-01'))
            ->setDateEnd(new \DateTimeImmutable('2026-03-31'))
            ->setStatus('OPEN');

        $manager->persist($periodM01);
        $manager->persist($periodM02);
        $manager->persist($periodM03);

        return [
            'm01' => $periodM01,
            'm02' => $periodM02,
            'm03' => $periodM03,
        ];
    }

    /**
     * @return array{
     *     superAdmin: array{0: User, 1: Member},
     *     treasurer: array{0: User, 1: Member},
     *     member1: array{0: User, 1: Member},
     *     member2: array{0: User, 1: Member},
     *     member3: array{0: User, 1: Member}
     * }
     */
    private function createUsersAndMembers(ObjectManager $manager): array
    {
        $profiles = [
            'superAdmin' => $this->createUserWithMember(
                email: 'admin@caisse.local',
                role: 'ROLE_ADMIN',
                name: 'Super Admin',
                phone: '+2250700000001',
                quartier: 'Plateau'
            ),
            'treasurer' => $this->createUserWithMember(
                email: 'treasurer@caisse.local',
                role: 'ROLE_TREASURER',
                name: 'Trésorier Général',
                phone: '+2250700000002',
                quartier: 'Cocody'
            ),
            'member1' => $this->createUserWithMember(
                email: 'member1@caisse.local',
                role: 'ROLE_MEMBER',
                name: 'Awa Konan',
                phone: '+2250700000003',
                quartier: 'Yopougon'
            ),
            'member2' => $this->createUserWithMember(
                email: 'member2@caisse.local',
                role: 'ROLE_MEMBER',
                name: 'Bamba Traoré',
                phone: '+2250700000004',
                quartier: 'Abobo'
            ),
            'member3' => $this->createUserWithMember(
                email: 'member3@caisse.local',
                role: 'ROLE_MEMBER',
                name: 'Chloé Kouassi',
                phone: '+2250700000005',
                quartier: 'Marcory'
            ),
        ];

        foreach ($profiles as [$user, $member]) {
            $manager->persist($user);
            $manager->persist($member);
        }

        return $profiles;
    }

    private function createOrdinarySeries(ObjectManager $manager, EventCategory $ordinaryCategory): EventSeries
    {
        $series = (new EventSeries())
            ->setCategory($ordinaryCategory)
            ->setRecurrenceType('WEEKLY')
            ->setIntervalValue(2)
            ->setDayOfWeek('SUNDAY')
            ->setAmountPerOccurrence('5000.00')
            ->setActive(true);

        $manager->persist($series);

        return $series;
    }

    /**
     * @param array{m01: Period, m02: Period, m03: Period} $periods
     *
     * @return array{
     *     occ1: EventOccurrence,
     *     occ2: EventOccurrence,
     *     occ3: EventOccurrence,
     *     occ4: EventOccurrence,
     *     occ5: EventOccurrence,
     *     occ6: EventOccurrence
     * }
     */
    private function createOccurrences(ObjectManager $manager, EventSeries $series, array $periods): array
    {
        $occurrences = [
            'occ1' => (new EventOccurrence())
                ->setSeries($series)
                ->setPeriod($periods['m01'])
                ->setDateOccurrence(new \DateTimeImmutable('2026-01-04'))
                ->setStatus(OccurrenceStatus::CLOSED),
            'occ2' => (new EventOccurrence())
                ->setSeries($series)
                ->setPeriod($periods['m01'])
                ->setDateOccurrence(new \DateTimeImmutable('2026-01-18'))
                ->setStatus(OccurrenceStatus::CLOSED),
            'occ3' => (new EventOccurrence())
                ->setSeries($series)
                ->setPeriod($periods['m02'])
                ->setDateOccurrence(new \DateTimeImmutable('2026-02-01'))
                ->setStatus(OccurrenceStatus::CLOSED),
            'occ4' => (new EventOccurrence())
                ->setSeries($series)
                ->setPeriod($periods['m02'])
                ->setDateOccurrence(new \DateTimeImmutable('2026-02-15'))
                ->setStatus(OccurrenceStatus::OPEN),
            'occ5' => (new EventOccurrence())
                ->setSeries($series)
                ->setPeriod($periods['m03'])
                ->setDateOccurrence(new \DateTimeImmutable('2026-03-01'))
                ->setStatus(OccurrenceStatus::OPEN),
            'occ6' => (new EventOccurrence())
                ->setSeries($series)
                ->setPeriod($periods['m03'])
                ->setDateOccurrence(new \DateTimeImmutable('2026-03-15'))
                ->setStatus(OccurrenceStatus::OPEN),
        ];

        foreach ($occurrences as $occurrence) {
            $manager->persist($occurrence);
        }

        return $occurrences;
    }

    /**
     * @param array{m01: Period, m02: Period, m03: Period} $periods
     *
     * @return array{medicalSupport: ExceptionalEvent, schoolSupport: ExceptionalEvent}
     */
    private function createExceptionalEvents(ObjectManager $manager, EventCategory $exceptionalCategory, array $periods): array
    {
        $medicalSupport = (new ExceptionalEvent())
            ->setPeriod($periods['m02'])
            ->setCategory($exceptionalCategory)
            ->setName('Soutien médical')
            ->setExpectedAmountPerMember('15000.00')
            ->setStatus(ExceptionalEventStatus::OPEN);

        $schoolSupport = (new ExceptionalEvent())
            ->setPeriod($periods['m03'])
            ->setCategory($exceptionalCategory)
            ->setName('Rentrée scolaire')
            ->setExpectedAmountPerMember('10000.00')
            ->setStatus(ExceptionalEventStatus::OPEN);

        $manager->persist($medicalSupport);
        $manager->persist($schoolSupport);

        return [
            'medicalSupport' => $medicalSupport,
            'schoolSupport' => $schoolSupport,
        ];
    }

    /**
     * @param array{
     *     superAdmin: array{0: User, 1: Member},
     *     treasurer: array{0: User, 1: Member},
     *     member1: array{0: User, 1: Member},
     *     member2: array{0: User, 1: Member},
     *     member3: array{0: User, 1: Member}
     * } $profiles
     * @param array{m01: Period, m02: Period, m03: Period} $periods
     * @param array{
     *     occ1: EventOccurrence,
     *     occ2: EventOccurrence,
     *     occ3: EventOccurrence,
     *     occ4: EventOccurrence,
     *     occ5: EventOccurrence,
     *     occ6: EventOccurrence
     * } $occurrences
     */
    private function createOrdinaryMovements(ObjectManager $manager, array $profiles, array $periods, array $occurrences): void
    {
        $treasurerUser = $profiles['treasurer'][0];
        $member1 = $profiles['member1'][1];
        $member2 = $profiles['member2'][1];
        $member3 = $profiles['member3'][1];

        $member1Payment = (new Movement())
            ->setType(MovementType::ENTRY)
            ->setAmount('20000.00')
            ->setDateOperation(new \DateTimeImmutable('2026-02-16'))
            ->setMember($member1)
            ->setCreatedByUser($treasurerUser)
            ->setPeriod($periods['m02'])
            ->setEventOccurrence($occurrences['occ4'])
            ->setNote('Paiement ordinaire avec rattrapage FIFO (4 occurrences)');

        $manager->persist($member1Payment);

        foreach (['occ1', 'occ2', 'occ3', 'occ4'] as $occurrenceKey) {
            $manager->persist(
                (new PaymentAllocation())
                    ->setPaymentMovement($member1Payment)
                    ->setEventOccurrence($occurrences[$occurrenceKey])
                    ->setAmountAllocated('5000.00')
            );
        }

        $member2Payment = (new Movement())
            ->setType(MovementType::ENTRY)
            ->setAmount('10000.00')
            ->setDateOperation(new \DateTimeImmutable('2026-03-02'))
            ->setMember($member2)
            ->setCreatedByUser($treasurerUser)
            ->setPeriod($periods['m03'])
            ->setEventOccurrence($occurrences['occ5'])
            ->setNote('Paiement ordinaire partiel (2 occurrences)');

        $manager->persist($member2Payment);
        $manager->persist(
            (new PaymentAllocation())
                ->setPaymentMovement($member2Payment)
                ->setEventOccurrence($occurrences['occ3'])
                ->setAmountAllocated('5000.00')
        );
        $manager->persist(
            (new PaymentAllocation())
                ->setPaymentMovement($member2Payment)
                ->setEventOccurrence($occurrences['occ4'])
                ->setAmountAllocated('5000.00')
        );

        $member3Payment = (new Movement())
            ->setType(MovementType::ENTRY)
            ->setAmount('5000.00')
            ->setDateOperation(new \DateTimeImmutable('2026-03-16'))
            ->setMember($member3)
            ->setCreatedByUser($treasurerUser)
            ->setPeriod($periods['m03'])
            ->setEventOccurrence($occurrences['occ6'])
            ->setNote('Paiement ordinaire courant');

        $manager->persist($member3Payment);
        $manager->persist(
            (new PaymentAllocation())
                ->setPaymentMovement($member3Payment)
                ->setEventOccurrence($occurrences['occ6'])
                ->setAmountAllocated('5000.00')
        );
    }

    /**
     * @param array{
     *     superAdmin: array{0: User, 1: Member},
     *     treasurer: array{0: User, 1: Member},
     *     member1: array{0: User, 1: Member},
     *     member2: array{0: User, 1: Member},
     *     member3: array{0: User, 1: Member}
     * } $profiles
     * @param array{medicalSupport: ExceptionalEvent, schoolSupport: ExceptionalEvent} $events
     */
    private function createExceptionalMovements(ObjectManager $manager, array $profiles, array $events): void
    {
        $treasurerUser = $profiles['treasurer'][0];
        $member1 = $profiles['member1'][1];
        $member2 = $profiles['member2'][1];
        $member3 = $profiles['member3'][1];
        $medicalSupport = $events['medicalSupport'];
        $schoolSupport = $events['schoolSupport'];

        $exceptionalContributions = [
            [$member1, $medicalSupport, '15000.00', '2026-02-20', 'Contribution médicale complète'],
            [$member2, $medicalSupport, '18000.00', '2026-02-21', 'Contribution médicale avec reliquat'],
            [$member3, $medicalSupport, '10000.00', '2026-02-22', 'Contribution médicale partielle'],
            [$member1, $schoolSupport, '10000.00', '2026-03-10', 'Contribution rentrée scolaire'],
            [$member2, $schoolSupport, '10000.00', '2026-03-11', 'Contribution rentrée scolaire'],
            [$member3, $schoolSupport, '5000.00', '2026-03-12', 'Contribution rentrée scolaire partielle'],
        ];

        foreach ($exceptionalContributions as [$member, $event, $amount, $dateOperation, $note]) {
            $manager->persist(
                (new Movement())
                    ->setType(MovementType::ENTRY)
                    ->setAmount($amount)
                    ->setDateOperation(new \DateTimeImmutable($dateOperation))
                    ->setMember($member)
                    ->setCreatedByUser($treasurerUser)
                    ->setPeriod($event->getPeriod())
                    ->setExceptionalEvent($event)
                    ->setNote($note)
            );
        }

        $cashOut = (new Movement())
            ->setType(MovementType::EXIT)
            ->setAmount('12000.00')
            ->setDateOperation(new \DateTimeImmutable('2026-03-20'))
            ->setMember($member2)
            ->setCreatedByUser($treasurerUser)
            ->setPeriod($schoolSupport->getPeriod())
            ->setExceptionalEvent($schoolSupport)
            ->setNote('Décaissement bénéficiaire avec financement mixte');

        $manager->persist($cashOut);
        $manager->persist(
            (new CashOutSourceBreakdown())
                ->setCashoutMovement($cashOut)
                ->setSourceCategory(SourceCategory::EXCEPTIONAL)
                ->setAmountSource('9000.00')
        );
        $manager->persist(
            (new CashOutSourceBreakdown())
                ->setCashoutMovement($cashOut)
                ->setSourceCategory(SourceCategory::ORDINARY)
                ->setAmountSource('3000.00')
        );

        $schoolSupport
            ->setBeneficiaryMember($member2)
            ->setStatus(ExceptionalEventStatus::CLOSED);
    }

    /**
     * @param array{
     *     superAdmin: array{0: User, 1: Member},
     *     treasurer: array{0: User, 1: Member},
     *     member1: array{0: User, 1: Member},
     *     member2: array{0: User, 1: Member},
     *     member3: array{0: User, 1: Member}
     * } $profiles
     * @param array{m01: Period, m02: Period, m03: Period} $periods
     */
    private function createLoanData(ObjectManager $manager, array $profiles, array $periods): void
    {
        $treasurerUser = $profiles['treasurer'][0];
        $member2 = $profiles['member2'][1];
        $member3 = $profiles['member3'][1];

        $loanRequested = (new Loan())
            ->setMember($member2)
            ->setAmountRequested('18000.00')
            ->setStatus(LoanStatus::REQUESTED);

        $loanDisbursed = (new Loan())
            ->setMember($member3)
            ->setAmountRequested('30000.00')
            ->setAmountApproved('25000.00')
            ->setStatus(LoanStatus::DISBURSED);

        $manager->persist($loanRequested);
        $manager->persist($loanDisbursed);

        $manager->persist(
            (new Movement())
                ->setType(MovementType::EXIT)
                ->setAmount('25000.00')
                ->setDateOperation(new \DateTimeImmutable('2026-02-14'))
                ->setMember($member3)
                ->setCreatedByUser($treasurerUser)
                ->setPeriod($periods['m02'])
                ->setLoan($loanDisbursed)
                ->setNote('Décaissement prêt approuvé')
        );
        $manager->persist(
            (new Movement())
                ->setType(MovementType::ENTRY)
                ->setAmount('10000.00')
                ->setDateOperation(new \DateTimeImmutable('2026-03-22'))
                ->setMember($member3)
                ->setCreatedByUser($treasurerUser)
                ->setPeriod($periods['m03'])
                ->setLoan($loanDisbursed)
                ->setNote('Remboursement partiel du prêt')
        );
    }
}
