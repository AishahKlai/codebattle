/** Ссылка-приглашение /join/КОД → сразу в комнату (после входа в аккаунт). */
import { navigate } from '../routing/router.js';

const JoinPage = {
  title: 'Приглашение',
  render: () => '<div class="text-center text-cyan-500 py-10"><i class="fa-solid fa-spinner fa-spin"></i> Входим в комнату…</div>',
  mount(root, { code }) { navigate(`/battle/${String(code).toUpperCase()}`, { replace: true }); },
};

export default JoinPage;
