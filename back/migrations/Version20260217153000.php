<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\DBAL\Platforms\MySQLPlatform;
use Doctrine\Migrations\AbstractMigration;

final class Version20260217153000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Initial schema for caisse backend domain model';
    }

    public function up(Schema $schema): void
    {
        $this->abortIf(!$this->connection->getDatabasePlatform() instanceof MySQLPlatform, 'Migration can only be executed safely on mysql.');

        $this->addSql('CREATE TABLE app_user (id INT AUTO_INCREMENT NOT NULL, email VARCHAR(180) NOT NULL, roles JSON NOT NULL, password VARCHAR(255) NOT NULL, UNIQUE INDEX UNIQ_88BDF3E9E7927C74 (email), PRIMARY KEY(id)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB');

        $this->addSql('CREATE TABLE event_category (id INT AUTO_INCREMENT NOT NULL, code VARCHAR(40) NOT NULL, label VARCHAR(120) NOT NULL, active TINYINT(1) NOT NULL, UNIQUE INDEX UNIQ_3A338D6D77153098 (code), PRIMARY KEY(id)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB');

        $this->addSql('CREATE TABLE period_type (id INT AUTO_INCREMENT NOT NULL, code VARCHAR(40) NOT NULL, label VARCHAR(120) NOT NULL, active TINYINT(1) NOT NULL, UNIQUE INDEX UNIQ_4D95917077153098 (code), PRIMARY KEY(id)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB');

        $this->addSql('CREATE TABLE member (id INT AUTO_INCREMENT NOT NULL, user_id INT NOT NULL, name VARCHAR(255) NOT NULL, phone VARCHAR(40) DEFAULT NULL, quartier VARCHAR(100) DEFAULT NULL, photo VARCHAR(255) DEFAULT NULL, status VARCHAR(30) NOT NULL, UNIQUE INDEX UNIQ_70E4FA78A76ED395 (user_id), PRIMARY KEY(id)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB');
        $this->addSql('ALTER TABLE member ADD CONSTRAINT FK_70E4FA78A76ED395 FOREIGN KEY (user_id) REFERENCES app_user (id) ON DELETE CASCADE');

        $this->addSql('CREATE TABLE period (id INT AUTO_INCREMENT NOT NULL, type_id INT NOT NULL, date_start DATE NOT NULL, date_end DATE NOT NULL, code VARCHAR(40) NOT NULL, status VARCHAR(30) NOT NULL, INDEX IDX_6184664DC54C8C93 (type_id), UNIQUE INDEX UNIQ_6184664D77153098 (code), PRIMARY KEY(id)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB');
        $this->addSql('ALTER TABLE period ADD CONSTRAINT FK_6184664DC54C8C93 FOREIGN KEY (type_id) REFERENCES period_type (id)');

        $this->addSql('CREATE TABLE event_series (id INT AUTO_INCREMENT NOT NULL, category_id INT NOT NULL, recurrence_type VARCHAR(30) NOT NULL, interval_value INT NOT NULL, day_of_week VARCHAR(20) NOT NULL, amount_per_occurrence NUMERIC(12, 2) NOT NULL, active TINYINT(1) NOT NULL, INDEX IDX_4504196212469DE2 (category_id), PRIMARY KEY(id)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB');
        $this->addSql('ALTER TABLE event_series ADD CONSTRAINT FK_4504196212469DE2 FOREIGN KEY (category_id) REFERENCES event_category (id)');

        $this->addSql('CREATE TABLE event_occurrence (id INT AUTO_INCREMENT NOT NULL, series_id INT NOT NULL, period_id INT NOT NULL, date_occurrence DATE NOT NULL, status VARCHAR(255) NOT NULL, INDEX IDX_7F48EDC4D8D7D82C (series_id), INDEX IDX_7F48EDC4629F605D (period_id), PRIMARY KEY(id)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB');
        $this->addSql('ALTER TABLE event_occurrence ADD CONSTRAINT FK_7F48EDC4D8D7D82C FOREIGN KEY (series_id) REFERENCES event_series (id)');
        $this->addSql('ALTER TABLE event_occurrence ADD CONSTRAINT FK_7F48EDC4629F605D FOREIGN KEY (period_id) REFERENCES period (id)');

        $this->addSql('CREATE TABLE loan (id INT AUTO_INCREMENT NOT NULL, member_id INT NOT NULL, amount_requested NUMERIC(12, 2) NOT NULL, amount_approved NUMERIC(12, 2) DEFAULT NULL, status VARCHAR(255) NOT NULL, INDEX IDX_1B68184F7597D3FE (member_id), PRIMARY KEY(id)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB');
        $this->addSql('ALTER TABLE loan ADD CONSTRAINT FK_1B68184F7597D3FE FOREIGN KEY (member_id) REFERENCES member (id)');

        $this->addSql('CREATE TABLE exceptional_event (id INT AUTO_INCREMENT NOT NULL, period_id INT NOT NULL, category_id INT NOT NULL, beneficiary_member_id INT DEFAULT NULL, name VARCHAR(255) NOT NULL, expected_amount_per_member NUMERIC(12, 2) NOT NULL, status VARCHAR(255) NOT NULL, INDEX IDX_A56BB5A4629F605D (period_id), INDEX IDX_A56BB5A412469DE2 (category_id), INDEX IDX_A56BB5A4DA670D89 (beneficiary_member_id), PRIMARY KEY(id)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB');
        $this->addSql('ALTER TABLE exceptional_event ADD CONSTRAINT FK_A56BB5A4629F605D FOREIGN KEY (period_id) REFERENCES period (id)');
        $this->addSql('ALTER TABLE exceptional_event ADD CONSTRAINT FK_A56BB5A412469DE2 FOREIGN KEY (category_id) REFERENCES event_category (id)');
        $this->addSql('ALTER TABLE exceptional_event ADD CONSTRAINT FK_A56BB5A4DA670D89 FOREIGN KEY (beneficiary_member_id) REFERENCES member (id) ON DELETE SET NULL');

        $this->addSql("CREATE TABLE movement (id INT AUTO_INCREMENT NOT NULL, member_id INT DEFAULT NULL, created_by_user_id INT NOT NULL, period_id INT NOT NULL, event_occurrence_id INT DEFAULT NULL, exceptional_event_id INT DEFAULT NULL, loan_id INT DEFAULT NULL, type VARCHAR(255) NOT NULL, amount NUMERIC(12, 2) NOT NULL, date_operation DATE NOT NULL, note LONGTEXT DEFAULT NULL, created_at DATETIME NOT NULL COMMENT '(DC2Type:datetime_immutable)', INDEX IDX_7E9F2A46D76F90D6 (member_id), INDEX IDX_7E9F2A462B03380F (created_by_user_id), INDEX IDX_7E9F2A46629F605D (period_id), INDEX IDX_7E9F2A46A89E88FC (event_occurrence_id), INDEX IDX_7E9F2A466D7D95A3 (exceptional_event_id), INDEX IDX_7E9F2A4698D3E173 (loan_id), PRIMARY KEY(id)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB");
        $this->addSql('ALTER TABLE movement ADD CONSTRAINT FK_7E9F2A46D76F90D6 FOREIGN KEY (member_id) REFERENCES member (id) ON DELETE SET NULL');
        $this->addSql('ALTER TABLE movement ADD CONSTRAINT FK_7E9F2A462B03380F FOREIGN KEY (created_by_user_id) REFERENCES app_user (id)');
        $this->addSql('ALTER TABLE movement ADD CONSTRAINT FK_7E9F2A46629F605D FOREIGN KEY (period_id) REFERENCES period (id)');
        $this->addSql('ALTER TABLE movement ADD CONSTRAINT FK_7E9F2A46A89E88FC FOREIGN KEY (event_occurrence_id) REFERENCES event_occurrence (id) ON DELETE SET NULL');
        $this->addSql('ALTER TABLE movement ADD CONSTRAINT FK_7E9F2A466D7D95A3 FOREIGN KEY (exceptional_event_id) REFERENCES exceptional_event (id) ON DELETE SET NULL');
        $this->addSql('ALTER TABLE movement ADD CONSTRAINT FK_7E9F2A4698D3E173 FOREIGN KEY (loan_id) REFERENCES loan (id) ON DELETE SET NULL');

        $this->addSql('CREATE TABLE payment_allocation (id INT AUTO_INCREMENT NOT NULL, payment_movement_id INT NOT NULL, event_occurrence_id INT NOT NULL, amount_allocated NUMERIC(12, 2) NOT NULL, INDEX IDX_66A0A18B175A26A2 (payment_movement_id), INDEX IDX_66A0A18BA89E88FC (event_occurrence_id), PRIMARY KEY(id)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB');
        $this->addSql('ALTER TABLE payment_allocation ADD CONSTRAINT FK_66A0A18B175A26A2 FOREIGN KEY (payment_movement_id) REFERENCES movement (id) ON DELETE CASCADE');
        $this->addSql('ALTER TABLE payment_allocation ADD CONSTRAINT FK_66A0A18BA89E88FC FOREIGN KEY (event_occurrence_id) REFERENCES event_occurrence (id) ON DELETE CASCADE');

        $this->addSql('CREATE TABLE cash_out_source_breakdown (id INT AUTO_INCREMENT NOT NULL, cashout_movement_id INT NOT NULL, source_category VARCHAR(255) NOT NULL, amount_source NUMERIC(12, 2) NOT NULL, INDEX IDX_E4DB39B913EBA45B (cashout_movement_id), PRIMARY KEY(id)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB');
        $this->addSql('ALTER TABLE cash_out_source_breakdown ADD CONSTRAINT FK_E4DB39B913EBA45B FOREIGN KEY (cashout_movement_id) REFERENCES movement (id) ON DELETE CASCADE');
    }

    public function down(Schema $schema): void
    {
        $this->abortIf(!$this->connection->getDatabasePlatform() instanceof MySQLPlatform, 'Migration can only be executed safely on mysql.');

        $this->addSql('ALTER TABLE cash_out_source_breakdown DROP FOREIGN KEY FK_E4DB39B913EBA45B');
        $this->addSql('ALTER TABLE payment_allocation DROP FOREIGN KEY FK_66A0A18B175A26A2');
        $this->addSql('ALTER TABLE payment_allocation DROP FOREIGN KEY FK_66A0A18BA89E88FC');
        $this->addSql('ALTER TABLE movement DROP FOREIGN KEY FK_7E9F2A46D76F90D6');
        $this->addSql('ALTER TABLE movement DROP FOREIGN KEY FK_7E9F2A462B03380F');
        $this->addSql('ALTER TABLE movement DROP FOREIGN KEY FK_7E9F2A46629F605D');
        $this->addSql('ALTER TABLE movement DROP FOREIGN KEY FK_7E9F2A46A89E88FC');
        $this->addSql('ALTER TABLE movement DROP FOREIGN KEY FK_7E9F2A466D7D95A3');
        $this->addSql('ALTER TABLE movement DROP FOREIGN KEY FK_7E9F2A4698D3E173');
        $this->addSql('ALTER TABLE exceptional_event DROP FOREIGN KEY FK_A56BB5A4629F605D');
        $this->addSql('ALTER TABLE exceptional_event DROP FOREIGN KEY FK_A56BB5A412469DE2');
        $this->addSql('ALTER TABLE exceptional_event DROP FOREIGN KEY FK_A56BB5A4DA670D89');
        $this->addSql('ALTER TABLE loan DROP FOREIGN KEY FK_1B68184F7597D3FE');
        $this->addSql('ALTER TABLE event_occurrence DROP FOREIGN KEY FK_7F48EDC4D8D7D82C');
        $this->addSql('ALTER TABLE event_occurrence DROP FOREIGN KEY FK_7F48EDC4629F605D');
        $this->addSql('ALTER TABLE event_series DROP FOREIGN KEY FK_4504196212469DE2');
        $this->addSql('ALTER TABLE period DROP FOREIGN KEY FK_6184664DC54C8C93');
        $this->addSql('ALTER TABLE member DROP FOREIGN KEY FK_70E4FA78A76ED395');

        $this->addSql('DROP TABLE cash_out_source_breakdown');
        $this->addSql('DROP TABLE payment_allocation');
        $this->addSql('DROP TABLE movement');
        $this->addSql('DROP TABLE exceptional_event');
        $this->addSql('DROP TABLE loan');
        $this->addSql('DROP TABLE event_occurrence');
        $this->addSql('DROP TABLE event_series');
        $this->addSql('DROP TABLE period');
        $this->addSql('DROP TABLE member');
        $this->addSql('DROP TABLE period_type');
        $this->addSql('DROP TABLE event_category');
        $this->addSql('DROP TABLE app_user');
    }
}
