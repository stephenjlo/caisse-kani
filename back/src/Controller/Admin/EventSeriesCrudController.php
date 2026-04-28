<?php

declare(strict_types=1);

namespace App\Controller\Admin;

use App\Entity\EventSeries;
use EasyCorp\Bundle\EasyAdminBundle\Config\Action;
use EasyCorp\Bundle\EasyAdminBundle\Config\Actions;
use EasyCorp\Bundle\EasyAdminBundle\Config\Crud;
use EasyCorp\Bundle\EasyAdminBundle\Controller\AbstractCrudController;
use EasyCorp\Bundle\EasyAdminBundle\Field\AssociationField;
use EasyCorp\Bundle\EasyAdminBundle\Field\BooleanField;
use EasyCorp\Bundle\EasyAdminBundle\Field\ChoiceField;
use EasyCorp\Bundle\EasyAdminBundle\Field\IdField;
use EasyCorp\Bundle\EasyAdminBundle\Field\IntegerField;
use EasyCorp\Bundle\EasyAdminBundle\Field\NumberField;

class EventSeriesCrudController extends AbstractCrudController
{
    public static function getEntityFqcn(): string
    {
        return EventSeries::class;
    }

    public function configureCrud(Crud $crud): Crud
    {
        return $crud
            ->setEntityLabelInSingular('Série ordinaire')
            ->setEntityLabelInPlural('Séries ordinaires')
            ->setDefaultSort(['id' => 'DESC']);
    }

    public function configureActions(Actions $actions): Actions
    {
        return $actions->setPermission(Action::DELETE, 'ROLE_ADMIN');
    }

    public function configureFields(string $pageName): iterable
    {
        yield IdField::new('id')->hideOnForm();
        yield AssociationField::new('category', 'Catégorie')->autocomplete();
        yield ChoiceField::new('recurrenceType', 'Récurrence')
            ->setChoices([
                'WEEKLY' => 'WEEKLY',
                'MONTHLY' => 'MONTHLY',
            ]);
        yield IntegerField::new('intervalValue', 'Intervalle');
        yield ChoiceField::new('dayOfWeek', 'Jour')
            ->setChoices([
                'SUNDAY' => 'SUNDAY',
                'MONDAY' => 'MONDAY',
                'TUESDAY' => 'TUESDAY',
                'WEDNESDAY' => 'WEDNESDAY',
                'THURSDAY' => 'THURSDAY',
                'FRIDAY' => 'FRIDAY',
                'SATURDAY' => 'SATURDAY',
            ]);
        yield NumberField::new('amountPerOccurrence', 'Montant par occurrence')
            ->setNumDecimals(2);
        yield BooleanField::new('active', 'Actif');
    }
}

