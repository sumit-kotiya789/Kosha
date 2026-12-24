CREATE TABLE "events" (
	"chain_id" integer NOT NULL,
	"tx_hash" text NOT NULL,
	"log_index" integer NOT NULL,
	"block_number" bigint NOT NULL,
	"block_time" timestamp with time zone NOT NULL,
	"name" text NOT NULL,
	"wallets" text[] NOT NULL,
	"args" jsonb NOT NULL,
	CONSTRAINT "events_chain_id_tx_hash_log_index_pk" PRIMARY KEY("chain_id","tx_hash","log_index")
);
--> statement-breakpoint
CREATE TABLE "sync_state" (
	"chain_id" integer PRIMARY KEY NOT NULL,
	"last_block" bigint NOT NULL,
	"locked_until" timestamp (3) with time zone NOT NULL
);
--> statement-breakpoint
CREATE INDEX "events_newest" ON "events" USING btree ("chain_id","block_number","log_index");--> statement-breakpoint
CREATE INDEX "events_wallets" ON "events" USING gin ("wallets");