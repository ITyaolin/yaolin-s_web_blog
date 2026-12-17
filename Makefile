# yaolin 的小站 · 构建与发布入口
#
#   make                       编译静态渲染器（tools/render.c → tools/render）
#   make render                渲染 posts/ → posts/p-*.html、posts.json、feed.xml、sitemap.xml（并清理过期静态页）
#   make drafts                同上，但包含 draft: true 的草稿（本地预览用）
#   make check                 检查产物是否已是最新（CI / 推送前校验，过期退出码为 1）
#   make new TITLE="标题"      快速新建带 front matter 的文章（可选 TAGS="标签1,标签2"）
#   make dev                   本地渲染（含草稿）并启动预览服务器 http://localhost:8017
#   make clean                 清理编译产物与本地生成的静态页

CC      ?= cc
CFLAGS  ?= -O2 -std=gnu11 -Wall -Wextra -Wpedantic -Wshadow
LDLIBS  ?= -lm
PORT    ?= 8017
RENDER  := tools/render

all: $(RENDER)

$(RENDER): tools/render.c
	$(CC) $(CFLAGS) -o $@ $< $(LDLIBS)

render: $(RENDER)
	./$(RENDER) --prune

drafts: $(RENDER)
	./$(RENDER) --drafts --prune

check: $(RENDER)
	./$(RENDER) --check

prune: $(RENDER)
	./$(RENDER) --prune

new:
	@chmod +x tools/new-post.sh
	@./tools/new-post.sh "$(TITLE)" "$(TAGS)"

dev: drafts
	@echo "本地预览：http://localhost:$(PORT) （按 Ctrl+C 停止）"
	@python3 -m http.server $(PORT)

clean:
	rm -f $(RENDER) tools/*.o posts/p-*.html posts.json feed.xml sitemap.xml
	rm -rf _site

.PHONY: all render drafts check prune new dev clean
