CREATE TABLE "sim_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"shop_id" uuid NOT NULL,
	"external_item_id" text NOT NULL,
	"external_variant_id" text,
	"name" text NOT NULL,
	"variant_name" text,
	"sku" text,
	"image_url" text,
	"stock" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sim_items_shop_id_external_item_id_external_variant_id_unique" UNIQUE NULLS NOT DISTINCT("shop_id","external_item_id","external_variant_id")
);
--> statement-breakpoint
ALTER TABLE "sim_items" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "sim_shops" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_user_id" uuid NOT NULL,
	"marketplace" "marketplace" NOT NULL,
	"external_shop_id" text NOT NULL,
	"shop_name" text NOT NULL,
	"access_token" text,
	"auth_code" text,
	"auth_code_expires_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sim_shops_auth_code_unique" UNIQUE("auth_code"),
	CONSTRAINT "sim_shops_owner_user_id_marketplace_unique" UNIQUE("owner_user_id","marketplace"),
	CONSTRAINT "sim_shops_marketplace_external_shop_id_unique" UNIQUE("marketplace","external_shop_id")
);
--> statement-breakpoint
ALTER TABLE "sim_shops" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "sim_items" ADD CONSTRAINT "sim_items_shop_id_sim_shops_id_fk" FOREIGN KEY ("shop_id") REFERENCES "public"."sim_shops"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sim_shops" ADD CONSTRAINT "sim_shops_owner_user_id_profiles_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "listings" ADD CONSTRAINT "listings_product_connection_unique" UNIQUE("product_id","connection_id");