// 톡톡 오락실 — 총 66종 오리지널 미니게임 카탈로그 (6개 카테고리)
(function () {
  const A = (window.ARCADE = window.ARCADE || {});

  A.CATS = {
    action:    { name: '액티브·터치',    color: '#F97316' },
    reflex:    { name: '순발력·타이밍',  color: '#D97706' },
    arcade:    { name: '아케이드·조작',  color: '#0EA5E9' },
    brain:     { name: '두뇌·수리',      color: '#16A34A' },
    memory:    { name: '기억·눈썰미',    color: '#8B5CF6' },
    quizsense: { name: '퀴즈·소리·센서', color: '#EC4899' }
  };

  A.GAMES = {
    // ================= 1. 액티브·터치 (10종) =================
    turbo_tap:       { cat:'action', name:'터보 연타',       emoji:'⚡', dur:15, better:'high', unit:'회', desc:'중앙 버튼을 최대한 빠르게 연타하세요!', tip:'양손 엄지나 검지로 번갈아 두드리면 폭발 가속!' },
    dual_sprint:     { cat:'action', name:'교차 전력질주',   emoji:'🏃', dur:15, better:'high', unit:'m',  desc:'왼발·오른발 버튼을 번갈아 눌러 트랙을 달리세요!', tip:'같은 발을 연속으로 누르면 잠깐 삐끗해요' },
    wipe_clean:      { cat:'action', name:'유리창 닦기',     emoji:'🫧', dur:15, better:'high', unit:'회', desc:'화면을 좌우로 크게 문질러 김 서린 창문을 닦아요!', tip:'끝에서 끝까지 시원하게 왕복해야 점수가 올라요' },
    balloon_pump:    { cat:'action', name:'펌프 터뜨리기',   emoji:'🎈', dur:20, better:'high', unit:'개', desc:'화면을 위아래로 쓸어 바람을 넣어 풍선을 터뜨려요!', tip:'풍선마다 터지는 압력이 달라요' },
    tug_pull:        { cat:'action', name:'줄다리기 당기기', emoji:'🪢', dur:15, better:'high', unit:'회', desc:'밧줄을 위에서 아래로 힘껏 끌어당겨요!', tip:'길고 빠르게 아래로 쓸어내리세요' },
    multi_hold:      { cat:'action', name:'멀티 핑거 홀드',  emoji:'🖐️', dur:30, better:'high', unit:'개', desc:'생겨나는 동그라미를 누른 채 떼지 말고 버티세요!', tip:'손가락 여러 개, 또는 옆 사람과 협동도 가능!' },
    red_green_dash:  { cat:'action', name:'멈춰라 질주',     emoji:'🚦', dur:30, better:'high', unit:'m',  desc:'초록불에만 전진 연타! 빨간불에 누르면 −10m 후퇴!', tip:'참가자 모두 같은 타이밍에 신호가 바뀌어요' },
    wood_chop:       { cat:'action', name:'장작 패기',       emoji:'🪓', dur:20, better:'high', unit:'개', desc:'나뭇가지가 없는 쪽 버튼을 빠르게 탭해 통나무를 베어요!', tip:'가지 쪽을 치면 잠깐 기절해요' },
    dig_treasure:    { cat:'action', name:'보물 굴착기',     emoji:'⛏️', dur:20, better:'high', unit:'m',  desc:'땅을 연타해 깊이 파고드세요! 단단한 바위는 빠르게 연타!', tip:'깊이 내려갈수록 보물이 쏟아져요' },
    bubble_pop_wrap: { cat:'action', name:'뽁뽁이 터뜨리기', emoji:'🔘', dur:20, better:'high', unit:'개', desc:'화면 가득한 뽁뽁이를 전부 터뜨리면 새 시트가 나와요!', tip:'손가락으로 연속 탭하며 전부 톡톡!' },

    // ================= 2. 순발력·타이밍 (10종) =================
    flash_react:     { cat:'reflex', name:'빛의 반응속도',   emoji:'⚡', dur:30, better:'low',  unit:'ms', penalty:1000, desc:'빨간 화면이 초록색으로 바뀌는 순간 즉시 탭! (5회 평균)', tip:'미리 누르면 부정출발 1000ms 벌점!' },
    blind_10sec:     { cat:'reflex', name:'감각 10초 멈추기', emoji:'⏱️', dur:20, better:'low',  unit:'초', penalty:10, desc:'3초 뒤 숫자가 숨겨집니다. 감으로 딱 10.00초에 STOP!', tip:'오차가 작을수록 높은 순위!' },
    mole_bonk:       { cat:'reflex', name:'두더지 팡팡',     emoji:'🐹', dur:25, better:'high', unit:'점', desc:'구멍에서 튀어나온 두더지를 빠르게 탭! 황금 두더지 +3!', tip:'💣 폭탄을 누르면 −2점' },
    color_balloon:   { cat:'reflex', name:'지정색 풍선잡기', emoji:'🎯', dur:25, better:'high', unit:'점', desc:'상단에 지정된 색깔의 풍선만 골라 터뜨리세요!', tip:'중간에 목표 색깔이 바뀌니 주의하세요' },
    piano_dash:      { cat:'reflex', name:'리듬 건반 질주',  emoji:'🎹', dur:20, better:'high', unit:'개', desc:'맨 아래 줄의 검은 건반만 차례대로 빠르게 탭!', tip:'흰 칸을 누르면 잠시 멈춰요' },
    arrow_reverse:   { cat:'reflex', name:'반전 화살표',     emoji:'🧭', dur:25, better:'high', unit:'점', desc:'파란 화살표는 정방향, 빨간 화살표는 반대 방향 입력!', tip:'빨간색에 속지 말고 침착하게!' },
    needle_stop:     { cat:'reflex', name:'골든 존 스톱',    emoji:'🎚️', dur:25, better:'high', unit:'점', desc:'움직이는 바늘이 중앙 골든 존에 올 때 탭!', tip:'PERFECT +3 · GREAT +2 · GOOD +1' },
    quick_draw:      { cat:'reflex', name:'서부 결투',       emoji:'🤠', dur:30, better:'high', unit:'점', desc:'"발사!" 신호가 떴을 때만 즉시 탭! 가짜 신호엔 참기!', tip:'가짜 신호("잠깐!", "아직!")에 누르면 −2점' },
    rhythm_drop:     { cat:'reflex', name:'노트 히트',       emoji:'🥁', dur:30, better:'high', unit:'점', desc:'3레인에서 떨어지는 노트가 판정선에 닿을 때 탭!', tip:'PERFECT +3 · GREAT +2 · 헛탭 −1' },
    bomb_defuse:     { cat:'reflex', name:'시한폭탄 해체',   emoji:'💣', dur:25, better:'high', unit:'개', desc:'표시된 색깔 순서대로 전선 버튼을 눌러 폭탄 해체!', tip:'틀리면 처음 순서부터 다시 연결돼요' },

    // ================= 3. 아케이드·조작 (10종) =================
    meteor_dodge:    { cat:'arcade', name:'운석 회피 비행',  emoji:'🚀', dur:30, better:'high', unit:'점', desc:'우주선을 드래그해 운석을 피하고 별을 모으세요!', tip:'운석에 부딪히면 −5점' },
    target_track:    { cat:'arcade', name:'원 안을 지켜라',  emoji:'🎯', dur:20, better:'high', unit:'초', desc:'움직이는 원 안에 손가락을 계속 대고 따라가세요!', tip:'시간이 갈수록 원이 작고 빨라져요' },
    tower_stack:     { cat:'arcade', name:'스카이 타워',     emoji:'🏗️', dur:30, better:'high', unit:'층', desc:'움직이는 블록을 타이밍 맞춰 차곡차곡 쌓아요!', tip:'삐져나온 부분은 잘려 점점 좁아져요' },
    snake_feast:     { cat:'arcade', name:'뱀 사과 먹기',    emoji:'🐍', dur:40, better:'high', unit:'개', desc:'방향 버튼이나 스와이프로 뱀을 조종해 사과를 먹어요!', tip:'벽이나 몸에 부딪히면 −2점 후 재시작' },
    flap_bird:       { cat:'arcade', name:'파닥파닥 비행',   emoji:'🐤', dur:30, better:'high', unit:'개', desc:'화면을 탭해 날갯짓하며 기둥 사이를 통과하세요!', tip:'리듬감 있게 톡톡 눌러야 안정적이에요' },
    brick_smash:     { cat:'arcade', name:'네온 벽돌깨기',   emoji:'🧱', dur:40, better:'high', unit:'개', desc:'하단 패들을 좌우로 움직여 공을 튕겨 벽돌을 깨세요!', tip:'공을 놓치면 −3점 후 다시 발사' },
    fruit_slice:     { cat:'arcade', name:'과일 슬라이스',   emoji:'🍉', dur:30, better:'high', unit:'점', desc:'날아오르는 과일을 손가락으로 쓱쓱 베어내세요!', tip:'폭탄을 베면 −3점!' },
    hoop_shoot:      { cat:'arcade', name:'무빙 농구 슛',    emoji:'🏀', dur:30, better:'high', unit:'골', desc:'농구공을 위로 휙 밀어 움직이는 골대에 슛!', tip:'골대가 이동하는 방향을 미리 예측하세요' },
    catcher_rain:    { cat:'arcade', name:'보석 바구니',     emoji:'🧺', dur:25, better:'high', unit:'점', desc:'바구니를 좌우로 움직여 떨어지는 보석을 받으세요!', tip:'💎 +3 · ⭐ +1 · 💣 −3' },
    soccer_pk:       { cat:'arcade', name:'승부차기 슛',     emoji:'⚽', dur:25, better:'high', unit:'골', desc:'움직이는 골키퍼를 피해 빈 방향(좌·중·우)으로 슛!', tip:'키퍼가 반대쪽으로 움직일 때 노려보세요' },

    // ================= 4. 두뇌·수리 (10종) =================
    speed_math:      { cat:'brain',  name:'스피드 암산',     emoji:'🧮', dur:30, better:'high', unit:'문제', desc:'더하기·빼기·곱하기 문제의 정답을 빠르게 고르세요!', tip:'오답 시 0.4초 잠금' },
    number_hunter:   { cat:'brain',  name:'1~20 숫자 사냥',  emoji:'🔢', dur:30, better:'high', unit:'개', desc:'뒤섞인 1부터 20까지 순서대로 빠르게 탭하세요!', tip:'20까지 다 찾으면 새 판이 즉시 나와요' },
    make_ten:        { cat:'brain',  name:'합쳐서 10 만들기', emoji:'🔟', dur:30, better:'high', unit:'쌍', desc:'더해서 정확히 10이 되는 두 숫자를 차례로 탭!', tip:'1+9, 2+8, 3+7, 4+6, 5+5' },
    vault_crack:     { cat:'brain',  name:'1~50 금고 해독',  emoji:'🔐', dur:45, better:'high', unit:'개', desc:'UP·DOWN 힌트로 1~50 비밀번호를 맞혀 금고를 여세요!', tip:'범위의 정중앙(25 → 12/37)부터 찍으면 최단 해독!' },
    color_trap:      { cat:'brain',  name:'스트룹 색깔 함정', emoji:'🎨', dur:25, better:'high', unit:'점', desc:'글자 뜻이 아니라 글자가 칠해진 실제 색깔을 고르세요!', tip:'파란색으로 쓰인 "빨강"의 정답은 파랑!' },
    order_rps:       { cat:'brain',  name:'청개구리 가위바위보', emoji:'✌️', dur:25, better:'high', unit:'점', desc:'이겨라·비겨라·져라 지시에 맞춰 알맞은 손을 내세요!', tip:'오답 −1점! 지시문을 끝까지 보세요' },
    fast_sort:       { cat:'brain',  name:'좌우 분류왕',     emoji:'↔️', dur:25, better:'high', unit:'점', desc:'가운데 그림이 왼쪽/오른쪽 중 어느 분류인지 빠르게 선택!', tip:'중간에 분류 주제가 바뀝니다' },
    bigger_side:     { cat:'brain',  name:'어느 쪽이 클까?', emoji:'⚖️', dur:25, better:'high', unit:'점', desc:'왼쪽과 오른쪽 두 식 중 더 큰 쪽을 고르세요! (같으면 =)', tip:'빠르게 어림짐작해 비교하세요' },
    odd_even_blitz:  { cat:'brain',  name:'홀짝 판독기',     emoji:'🎲', dur:20, better:'high', unit:'점', desc:'화면에 뜨는 숫자나 합이 홀수인지 짝수인지 즉시 탭!', tip:'끝자리 숫자만 보면 0.1초 만에 판단!' },
    change_master:   { cat:'brain',  name:'거스름돈 계산',   emoji:'💰', dur:35, better:'high', unit:'개', desc:'손님이 낸 돈에서 물건 가격을 뺀 거스름돈을 고르세요!', tip:'100원·500원 단위를 먼저 계산하면 빨라요' },

    // ================= 5. 기억·눈썰미 (10종) =================
    pattern_echo:    { cat:'memory', name:'불빛 순서 기억',  emoji:'🚦', dur:40, better:'high', unit:'회', desc:'패드가 반짝인 순서를 기억해 똑같이 따라 누르세요!', tip:'성공할수록 순서가 한 칸씩 길어져요' },
    digit_flash:     { cat:'memory', name:'순간 숫자 암기',  emoji:'🧠', dur:40, better:'high', unit:'회', desc:'잠깐 나타났다가 사라지는 숫자를 외워 입력하세요!', tip:'성공할수록 자릿수가 늘어납니다' },
    card_match:      { cat:'memory', name:'그림 짝 맞추기',  emoji:'🃏', dur:40, better:'high', unit:'쌍', desc:'카드를 뒤집어 같은 그림 두 장을 찾으세요!', tip:'이미 열어본 카드 위치를 기억하세요' },
    tint_finder:     { cat:'memory', name:'미세 색감 찾기',  emoji:'👁️', dur:30, better:'high', unit:'단계', desc:'비슷한 색 타일 중 색이 살짝 다른 한 칸을 찾으세요!', tip:'단계가 올라갈수록 색 차이가 미세해져요' },
    hidden_glyph:    { cat:'memory', name:'숨은 한글 찾기',  emoji:'🔍', dur:30, better:'high', unit:'개', desc:'비슷한 글자들 속에 숨어 있는 다른 한 글자를 찾으세요!', tip:'받침과 모음 모양을 유심히 살펴보세요' },
    perfect_circle:  { cat:'memory', name:'완벽한 원 그리기', emoji:'⭕', dur:25, better:'high', unit:'%', desc:'손가락으로 한 번에 원을 그려 진원도를 %로 측정!', tip:'여러 번 도전 가능! 최고 기록이 저장돼요' },
    emoji_count:     { cat:'memory', name:'몇 개일까?',      emoji:'🔢', dur:30, better:'high', unit:'개', desc:'화면 속 목표 이모지가 정확히 몇 개인지 세어 고르세요!', tip:'구역을 나눠 훑으면 실수가 줄어요' },
    grid_memory:     { cat:'memory', name:'타일 위치 기억',  emoji:'🟦', dur:35, better:'high', unit:'단계', desc:'잠깐 빛났다가 꺼진 타일의 위치를 모두 기억해 탭!', tip:'전체를 하나의 도형 모양으로 외워보세요' },
    mirror_match:    { cat:'memory', name:'똑같은 그림 찾기', emoji:'🪞', dur:30, better:'high', unit:'개', desc:'상단 샘플과 순서·그림이 완전히 같은 카드를 고르세요!', tip:'좌우 반전이나 한 개만 다른 함정에 주의!' },
    line_measure:    { cat:'memory', name:'눈대중 길이 맞추기', emoji:'📏', dur:30, better:'high', unit:'점', desc:'막대가 차오를 때 목표 % 지점에 정확히 맞춰 STOP!', tip:'오차 3% 이내 PERFECT +5점!' },

    // ================= 6. 퀴즈·소리·센서 (10종) =================
    chosung_quiz:    { cat:'quizsense', name:'초성 퀴즈',     emoji:'💬', dur:60, better:'high', unit:'개', desc:'초성과 힌트를 보고 정답 단어를 입력하세요!', tip:'모르면 패스 버튼으로 다음 문제!' },
    ox_trivia:       { cat:'quizsense', name:'OX 상식 퀴즈',  emoji:'⭕', dur:45, better:'high', unit:'개', desc:'상식 문장을 읽고 O 또는 X를 빠르게 선택하세요!', tip:'틀려도 감점은 없어요' },
    emoji_decode:    { cat:'quizsense', name:'이모지 해석 퀴즈', emoji:'😎', dur:45, better:'high', unit:'개', desc:'이모지 조합이 뜻하는 단어를 보기에서 고르세요!', tip:'이모지 두 개를 이어 상상해 보세요' },
    pun_quiz:        { cat:'quizsense', name:'아재 넌센스 퀴즈', emoji:'🤪', dur:45, better:'high', unit:'개', desc:'유쾌한 말장난 넌센스 문제의 정답을 고르세요!', tip:'진지하게 고민하면 함정에 빠져요' },
    proverb_fill:    { cat:'quizsense', name:'속담 빈칸 퀴즈', emoji:'📜', dur:45, better:'high', unit:'개', desc:'우리 속담의 빈칸에 들어갈 알맞은 말을 고르세요!', tip:'입으로 소리 내어 읽어보면 떠올라요' },
    shout_meter:     { cat:'quizsense', name:'데시벨 함성왕', emoji:'📣', dur:15, better:'high', unit:'점', mic:true, desc:'마이크에 대고 힘껏 소리를 지르세요! 성량이 클수록 고득점!', tip:'폰 아래쪽 마이크 가까이 대고 오래 외치세요' },
    long_breath:     { cat:'quizsense', name:'롱톤 버티기',   emoji:'🎤', dur:30, better:'high', unit:'초', mic:true, desc:'"아~~~" 소리를 끊지 않고 가장 길게 이어간 기록!', tip:'숨을 깊게 들이마시고 일정한 크기로 길게!' },
    candle_blow:     { cat:'quizsense', name:'생일 촛불 끄기', emoji:'🕯️', dur:25, better:'high', unit:'개', mic:true, desc:'폰 마이크에 후~ 바람을 불어 촛불을 연속으로 끄세요!', tip:'마이크 구멍을 향해 짧고 강하게 후~!' },
    silence_master:  { cat:'quizsense', name:'절대 침묵왕',   emoji:'🤫', dur:20, better:'high', unit:'초', mic:true, desc:'소리를 내지 않고 조용히 버틴 시간 측정! 소리가 나면 정지!', tip:'숨소리·기침·웃음소리도 주의하세요' },
    shake_freeze:    { cat:'quizsense', name:'흔들어! 얼음 땡', emoji:'🧊', dur:30, better:'high', unit:'점', motion:true, desc:'"흔들어!"엔 폰을 마구 흔들고, "얼음!"엔 딱 멈추세요!', tip:'얼음일 때 움직이면 −3점! (데모: 탭으로 흔들기)' },
    // ================= 추가 고급 마이크·센서 (6종 → 총 66종) =================
    voice_fly:       { cat:'quizsense', name:'목청 비행',     emoji:'🦜', dur:35, better:'high', unit:'개', mic:true, desc:'목소리를 크게 내면 새가 위로 날아올라요! 기둥 사이를 통과하세요', tip:'크게 = 위로, 조용히 = 아래로 (충돌 시 −1)' },
    pitch_match:     { cat:'quizsense', name:'음정 맞추기',   emoji:'🎶', dur:35, better:'high', unit:'점', mic:true, desc:'제시된 음(도~라)을 목소리로 똑같이 부르면 점수가 쭉쭉 올라요!', tip:'"아~" 하고 길게 부르세요. 옥타브는 달라도 인정돼요' },
    clap_369:        { cat:'quizsense', name:'369 박수',      emoji:'3️⃣', dur:30, better:'high', unit:'점', mic:true, desc:'일반 숫자는 버튼 탭! 3·6·9가 들어간 숫자엔 탭 대신 진짜 박수 👏', tip:'3·6·9에 버튼을 누르면 −2점! 점점 빨라져요' },
    beat_clap:       { cat:'quizsense', name:'박자 박수',     emoji:'🙌', dur:25, better:'high', unit:'점', mic:true, desc:'화면이 번쩍이는 박자에 딱 맞춰 손뼉을 치세요!', tip:'PERFECT +3 · GOOD +1 · 다 같이 치면 장관!' },
    egg_balance:     { cat:'quizsense', name:'계란 지키기',   emoji:'🥚', dur:30, better:'high', unit:'초', motion:true, desc:'폰을 살살 기울여 바람이 불어도 숟가락 위 계란이 안 떨어지게 버티기!', tip:'PC/센서 미지원 시 좌우 버튼으로도 조절 가능해요' },
    marble_tilt:     { cat:'quizsense', name:'구슬 굴리기',   emoji:'🎱', dur:30, better:'high', unit:'개', motion:true, desc:'폰을 기울여 구슬을 굴려 반짝이는 별을 모으세요!', tip:'검은 구멍에 빠지면 −2! (PC에서는 드래그 지원)' }
  };

  A.GAME_ORDER = Object.keys(A.GAMES);
})();
