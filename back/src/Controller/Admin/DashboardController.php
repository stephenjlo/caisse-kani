<?php

declare(strict_types=1);

namespace App\Controller\Admin;

use App\Entity\EventCategory;
use App\Entity\EventOccurrence;
use App\Entity\EventSeries;
use App\Entity\ExceptionalEvent;
use App\Entity\Period;
use App\Entity\PeriodType;
use EasyCorp\Bundle\EasyAdminBundle\Config\Dashboard;
use EasyCorp\Bundle\EasyAdminBundle\Config\MenuItem;
use EasyCorp\Bundle\EasyAdminBundle\Controller\AbstractDashboardController;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Annotation\Route;
use Symfony\Component\Security\Http\Attribute\IsGranted;

class DashboardController extends AbstractDashboardController
{
    #[Route('/admin', name: 'admin')]
    #[IsGranted('ROLE_TREASURER')]
    public function index(): Response
    {
        return $this->render('admin/dashboard.html.twig');
    }

    public function configureDashboard(): Dashboard
    {
        return Dashboard::new()
            ->setTitle('Caisse Admin');
    }

    public function configureMenuItems(): iterable
    {
        yield MenuItem::linkToDashboard('Dashboard', 'fa fa-home');
        yield MenuItem::section('Paramétrage');
        yield MenuItem::linkToCrud('Catégories évènement', 'fa fa-tags', EventCategory::class);
        yield MenuItem::linkToCrud('Types de période', 'fa fa-layer-group', PeriodType::class);
        yield MenuItem::linkToCrud('Périodes', 'fa fa-calendar', Period::class);
        yield MenuItem::linkToCrud('Séries ordinaires', 'fa fa-repeat', EventSeries::class);
        yield MenuItem::linkToCrud('Occurrences', 'fa fa-calendar-day', EventOccurrence::class);
        yield MenuItem::linkToCrud('Évènements exceptionnels', 'fa fa-star', ExceptionalEvent::class);

        yield MenuItem::section('Outils');
        yield MenuItem::linkToUrl('API Docs', 'fa fa-book', '/api');
    }
}
