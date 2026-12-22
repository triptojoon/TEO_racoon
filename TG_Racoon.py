import os
import warnings

# 1. 라이브러리 경고 및 환영 메시지 억제 (최상단 배치)
os.environ['PYGAME_HIDE_SUPPORT_PROMPT'] = '1'
warnings.filterwarnings("ignore", category=UserWarning, module='pygame.pkgdata')

import pygame
import sys

# --- 게임 상수 설정 ---
SCREEN_WIDTH = 800
SCREEN_HEIGHT = 600
FPS = 60
GRAVITY = 0.8
JUMP_POWER = -14
MOVE_SPEED = 5

# 색상 정의 (RGB)
COLORS = {
    "BG": (176, 224, 230),
    "PLAYER": (139, 69, 19),
    "OBSTACLE": (220, 20, 60),
    "ACORN": (34, 139, 34),
    "GOAL": (255, 215, 0),
    "GROUND": (100, 100, 100)
}


class Player(pygame.sprite.Sprite):
    def __init__(self):
        super().__init__()
        self.reset_state()

    def reset_state(self):
        self.width = 40
        self.height = 40
        self.image = pygame.Surface([self.width, self.height])
        self.image.fill(COLORS["PLAYER"])
        self.rect = self.image.get_rect()
        self.rect.x = 100
        self.rect.y = SCREEN_HEIGHT - 100
        self.change_x = 0
        self.change_y = 0
        self.jump_count = 0
        self.is_big = False

    def update(self):
        # 중력 적용
        self.change_y += GRAVITY
        self.rect.y += self.change_y

        # 바닥 충돌 처리
        if self.rect.bottom > SCREEN_HEIGHT - 20:
            self.rect.bottom = SCREEN_HEIGHT - 20
            self.change_y = 0
            self.jump_count = 0

        # 수평 이동
        self.rect.x += self.change_x

        # 화면 경계 제한
        if self.rect.left < 0: self.rect.left = 0
        if self.rect.right > SCREEN_WIDTH: self.rect.right = SCREEN_WIDTH

    def jump(self):
        if self.jump_count < 2:
            self.change_y = JUMP_POWER
            self.jump_count += 1

    def grow(self):
        if not self.is_big:
            old_center = self.rect.center
            self.width, self.height = 70, 70
            self.image = pygame.Surface([self.width, self.height])
            self.image.fill(COLORS["PLAYER"])
            self.rect = self.image.get_rect()
            self.rect.center = old_center
            self.is_big = True


class Game:
    def __init__(self):
        pygame.init()
        # macOS 윈도우 생성 호환성 확보
        self.screen = pygame.display.set_mode([SCREEN_WIDTH, SCREEN_HEIGHT])
        pygame.display.set_caption("Raccoon Adventure - Manager Kim")
        self.clock = pygame.time.Clock()
        self.running = True
        self.stage_level = 1
        self.load_stage()

    def load_stage(self):
        self.all_sprites = pygame.sprite.Group()
        self.obstacles = pygame.sprite.Group()
        self.acorns = pygame.sprite.Group()

        self.player = Player()
        self.all_sprites.add(self.player)

        # 스테이지 구성 데이터
        if self.stage_level == 1:
            obs_list = [[300, 530, 60, 50], [550, 480, 60, 100]]
            acorn_list = [[400, 400]]
            goal_pos = [720, 530]
        elif self.stage_level == 2:
            obs_list = [[200, 530, 40, 50], [400, 530, 40, 50], [600, 450, 60, 130]]
            acorn_list = [[250, 400], [500, 350]]
            goal_pos = [720, 530]
        else:
            print("모든 스테이지를 클리어했습니다.")
            self.running = False
            return

        for data in obs_list:
            o = pygame.sprite.Sprite()
            o.image = pygame.Surface([data[2], data[3]])
            o.image.fill(COLORS["OBSTACLE"])
            o.rect = o.image.get_rect(topleft=(data[0], data[1]))
            self.obstacles.add(o)
            self.all_sprites.add(o)

        for data in acorn_list:
            a = pygame.sprite.Sprite()
            a.image = pygame.Surface([20, 20])
            a.image.fill(COLORS["ACORN"])
            a.rect = a.image.get_rect(topleft=(data[0], data[1]))
            self.acorns.add(a)
            self.all_sprites.add(a)

        self.goal = pygame.sprite.Sprite()
        self.goal.image = pygame.Surface([50, 50])
        self.goal.image.fill(COLORS["GOAL"])
        self.goal.rect = self.goal.image.get_rect(topleft=goal_pos)
        self.all_sprites.add(self.goal)

    def run(self):
        while self.running:
            for event in pygame.event.get():
                if event.type == pygame.QUIT:
                    self.running = False
                if event.type == pygame.KEYDOWN:
                    if event.key == pygame.K_SPACE: self.player.jump()
                    if event.key == pygame.K_LEFT: self.player.change_x = -MOVE_SPEED
                    if event.key == pygame.K_RIGHT: self.player.change_x = MOVE_SPEED
                if event.type == pygame.KEYUP:
                    if event.key in [pygame.K_LEFT, pygame.K_RIGHT]: self.player.change_x = 0

            self.all_sprites.update()

            # 충돌 로직
            if pygame.sprite.spritecollideany(self.player, self.obstacles):
                self.load_stage()  # Retry

            hits = pygame.sprite.spritecollide(self.player, self.acorns, True)
            if hits: self.player.grow()

            if pygame.sprite.collide_rect(self.player, self.goal):
                self.stage_level += 1
                self.load_stage()

            # 그리기
            self.screen.fill(COLORS["BG"])
            pygame.draw.rect(self.screen, COLORS["GROUND"], [0, SCREEN_HEIGHT - 20, SCREEN_WIDTH, 20])
            self.all_sprites.draw(self.screen)
            pygame.display.flip()
            self.clock.tick(FPS)

        pygame.quit()
        sys.exit()


if __name__ == "__main__":
    Game().run()