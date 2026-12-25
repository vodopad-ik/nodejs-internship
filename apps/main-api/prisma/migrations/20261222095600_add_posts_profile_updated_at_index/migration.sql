-- CreateIndex
CREATE INDEX "posts_profile_id_updated_at_idx" ON "main"."posts"("profile_id", "updated_at" DESC);
