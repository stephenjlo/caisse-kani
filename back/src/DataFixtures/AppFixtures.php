<?php

declare(strict_types=1);

namespace App\DataFixtures;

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
use Doctrine\Bundle\FixturesBundle\Fixture;
use Doctrine\Persistence\ObjectManager;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;

class AppFixtures extends Fixture
{
    public function __construct(private readonly UserPasswordHasherInterface $passwordHasher)
    {
    }

    public function load(ObjectManager $manager): void
    {
        $ordinaryCategory = (new EventCategory())
            ->setCode('ORDINARY')
            ->setLabel('Ordinary Meetings')
            ->setActive(true);

        $exceptionalCategory = (new EventCategory())
            ->setCode('EXCEPTIONAL')
            ->setLabel('Exceptional Events')
            ->setActive(true);

        $manager->persist($ordinaryCategory);
        $manager->persist($exceptionalCategory);

        $periodType = (new PeriodType())
            ->setCode('QUARTER')
            ->setLabel('Quarterly Period')
            ->setActive(true);

        $manager->persist($periodType);

        $period = (new Period())
            ->setType($periodType)
            ->setCode('2026Q1')
            ->setDateStart(new \DateTimeImmutable('2026-01-01'))
            ->setDateEnd(new \DateTimeImmutable('2026-03-31'))
            ->setStatus('OPEN');

        $manager->persist($period);

        $admin = $this->createUserWithMember(
            email: 'admin@caisse.local',
            role: 'ROLE_ADMIN',
            name: 'Admin User',
            phone: '+22500000001',
            quartier: 'Centre'
        );
        $treasurer = $this->createUserWithMember(
            email: 'treasurer@caisse.local',
            role: 'ROLE_TREASURER',
            name: 'Treasurer User',
            phone: '+22500000002',
            quartier: 'Centre'
        );
        $memberOne = $this->createUserWithMember(
            email: 'member1@caisse.local',
            role: 'ROLE_MEMBER',
            name: 'Member One',
            phone: '+22500000003',
            quartier: 'Nord'
        );
        $memberTwo = $this->createUserWithMember(
            email: 'member2@caisse.local',
            role: 'ROLE_MEMBER',
            name: 'Member Two',
            phone: '+22500000004',
            quartier: 'Sud'
        );

        foreach ([$admin, $treasurer, $memberOne, $memberTwo] as [$user, $member]) {
            $manager->persist($user);
            $manager->persist($member);
        }

        $series = (new EventSeries())
            ->setCategory($ordinaryCategory)
            ->setRecurrenceType('WEEKLY')
            ->setIntervalValue(2)
            ->setDayOfWeek('SUNDAY')
            ->setAmountPerOccurrence('5000.00')
            ->setActive(true);

        $manager->persist($series);

        $occurrences = [
            (new EventOccurrence())
                ->setSeries($series)
                ->setPeriod($period)
                ->setDateOccurrence(new \DateTimeImmutable('2026-01-04'))
                ->setStatus(OccurrenceStatus::OPEN),
            (new EventOccurrence())
                ->setSeries($series)
                ->setPeriod($period)
                ->setDateOccurrence(new \DateTimeImmutable('2026-01-18'))
                ->setStatus(OccurrenceStatus::OPEN),
            (new EventOccurrence())
                ->setSeries($series)
                ->setPeriod($period)
                ->setDateOccurrence(new \DateTimeImmutable('2026-02-01'))
                ->setStatus(OccurrenceStatus::OPEN),
            (new EventOccurrence())
                ->setSeries($series)
                ->setPeriod($period)
                ->setDateOccurrence(new \DateTimeImmutable('2026-02-15'))
                ->setStatus(OccurrenceStatus::OPEN),
        ];

        foreach ($occurrences as $occurrence) {
            $manager->persist($occurrence);
        }

        $exceptionalEvent = (new ExceptionalEvent())
            ->setPeriod($period)
            ->setCategory($exceptionalCategory)
            ->setName('Support Family Event')
            ->setExpectedAmountPerMember('15000.00')
            ->setStatus(ExceptionalEventStatus::OPEN);

        $manager->persist($exceptionalEvent);

        $ordinaryPayment = (new Movement())
            ->setType(MovementType::ENTRY)
            ->setAmount('15000.00')
            ->setDateOperation(new \DateTimeImmutable('2026-02-15'))
            ->setMember($memberOne[1])
            ->setCreatedByUser($treasurer[0])
            ->setPeriod($period)
            ->setEventOccurrence($occurrences[3])
            ->setNote('Ordinary payment with FIFO catch-up');

        $manager->persist($ordinaryPayment);

        foreach ([$occurrences[0], $occurrences[1], $occurrences[2]] as $occurrence) {
            $allocation = (new PaymentAllocation())
                ->setPaymentMovement($ordinaryPayment)
                ->setEventOccurrence($occurrence)
                ->setAmountAllocated('5000.00');

            $manager->persist($allocation);
        }

        $exceptionalPayment = (new Movement())
            ->setType(MovementType::ENTRY)
            ->setAmount('20000.00')
            ->setDateOperation(new \DateTimeImmutable('2026-02-16'))
            ->setMember($memberOne[1])
            ->setCreatedByUser($treasurer[0])
            ->setPeriod($period)
            ->setExceptionalEvent($exceptionalEvent)
            ->setNote('Exceptional event partial/over payment example');

        $manager->persist($exceptionalPayment);

        $loan = (new Loan())
            ->setMember($memberTwo[1])
            ->setAmountRequested('30000.00')
            ->setAmountApproved('25000.00')
            ->setStatus(LoanStatus::DISBURSED);

        $manager->persist($loan);

        $loanDisbursement = (new Movement())
            ->setType(MovementType::EXIT)
            ->setAmount('25000.00')
            ->setDateOperation(new \DateTimeImmutable('2026-02-02'))
            ->setMember($memberTwo[1])
            ->setCreatedByUser($treasurer[0])
            ->setPeriod($period)
            ->setLoan($loan)
            ->setNote('Loan disbursement');

        $loanRepayment = (new Movement())
            ->setType(MovementType::ENTRY)
            ->setAmount('5000.00')
            ->setDateOperation(new \DateTimeImmutable('2026-02-10'))
            ->setMember($memberTwo[1])
            ->setCreatedByUser($treasurer[0])
            ->setPeriod($period)
            ->setLoan($loan)
            ->setNote('Loan repayment');

        $manager->persist($loanDisbursement);
        $manager->persist($loanRepayment);

        $manager->flush();
    }

    /**
     * @return array{0: User, 1: Member}
     */
    private function createUserWithMember(string $email, string $role, string $name, string $phone, string $quartier): array
    {
        $user = (new User())
            ->setEmail($email)
            ->setRoles([$role]);

        $user->setPassword($this->passwordHasher->hashPassword($user, 'password'));

        $member = (new Member())
            ->setName($name)
            ->setPhone($phone)
            ->setQuartier($quartier)
            ->setStatus('ACTIVE')
            ->setUser($user);

        return [$user, $member];
    }
}
