<?php

declare(strict_types=1);

namespace App\Controller\Admin;

use App\Entity\ExceptionalEvent;
use App\Enum\ExceptionalEventStatus;
use EasyCorp\Bundle\EasyAdminBundle\Config\Action;
use EasyCorp\Bundle\EasyAdminBundle\Config\Actions;
use EasyCorp\Bundle\EasyAdminBundle\Config\Crud;
use EasyCorp\Bundle\EasyAdminBundle\Controller\AbstractCrudController;
use EasyCorp\Bundle\EasyAdminBundle\Field\AssociationField;
use EasyCorp\Bundle\EasyAdminBundle\Field\ChoiceField;
use EasyCorp\Bundle\EasyAdminBundle\Field\IdField;
use EasyCorp\Bundle\EasyAdminBundle\Field\NumberField;
use EasyCorp\Bundle\EasyAdminBundle\Field\TextField;

class ExceptionalEventCrudController extends AbstractCrudController
{
    public static function getEntityFqcn(): string
    {
        return ExceptionalEvent::class;
    }

    public function configureCrud(Crud $crud): Crud
    {
        return $crud
            ->setEntityLabelInSingular('Évènement exceptionnel')
            ->setEntityLabelInPlural('Évènements exceptionnels')
            ->setDefaultSort(['id' => 'DESC']);
    }

    public function configureActions(Actions $actions): Actions
    {
        return $actions->setPermission(Action::DELETE, 'ROLE_ADMIN');
    }

    public function configureFields(string $pageName): iterable
    {
        yield IdField::new('id')->hideOnForm();
        yield TextField::new('name', 'Nom');
        yield AssociationField::new('period', 'Période')->autocomplete();
        yield AssociationField::new('category', 'Catégorie')->autocomplete();
        yield NumberField::new('expectedAmountPerMember', 'Montant prévu par membre')
            ->setNumDecimals(2);
        yield AssociationField::new('beneficiaryMember', 'Bénéficiaire')
            ->setRequired(false);
        yield ChoiceField::new('status')
            ->setChoices([
                'OPEN' => ExceptionalEventStatus::OPEN,
                'CLOSED' => ExceptionalEventStatus::CLOSED,
            ]);
    }
}
