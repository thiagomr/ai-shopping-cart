import { MigrationInterface, QueryRunner } from 'typeorm';

export class AssistantRunCostStatus1700000002000 implements MigrationInterface {
  name = 'AssistantRunCostStatus1700000002000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE assistant_runs ALTER COLUMN cost_usd DROP DEFAULT`);
    await queryRunner.query(`ALTER TABLE assistant_runs ADD COLUMN cost_status varchar(10) NOT NULL DEFAULT 'unknown'`);
    await queryRunner.query(`CREATE INDEX assistant_runs_created_at_idx ON assistant_runs(created_at DESC, id DESC)`);
    await queryRunner.query(`CREATE INDEX assistant_runs_model_idx ON assistant_runs(model)`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP INDEX assistant_runs_model_idx');
    await queryRunner.query('DROP INDEX assistant_runs_created_at_idx');
    await queryRunner.query('ALTER TABLE assistant_runs DROP COLUMN cost_status');
    await queryRunner.query(`ALTER TABLE assistant_runs ALTER COLUMN cost_usd SET DEFAULT 0`);
  }
}
