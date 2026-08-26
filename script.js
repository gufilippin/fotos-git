/**
 * GitHub Avatar Finder
 * Busca a foto e informações de um usuário do GitHub em tempo real conforme digita.
 */

document.addEventListener('DOMContentLoaded', () => {
  // Elementos do DOM
  const input = document.getElementById('username-input');
  const clearBtn = document.getElementById('clear-btn');

  // Estados do Card
  const stateEmpty = document.getElementById('state-empty');
  const stateLoading = document.getElementById('state-loading');
  const stateError = document.getElementById('state-error');
  const stateSuccess = document.getElementById('state-success');

  const errorMessage = document.getElementById('error-message');

  // Elementos de exibição do usuário
  const avatarImg = document.getElementById('avatar-img');
  const userName = document.getElementById('user-name');
  const userLogin = document.getElementById('user-login');
  const userBio = document.getElementById('user-bio');
  const statRepos = document.getElementById('stat-repos');
  const statFollowers = document.getElementById('stat-followers');
  const statFollowing = document.getElementById('stat-following');
  const profileLink = document.getElementById('profile-link');

  // Cache para evitar requisições repetidas na mesma sessão
  const cache = new Map();
  
  // AbortController para cancelar requisições anteriores ativas
  let currentAbortController = null;

  /**
   * Função Debounce para evitar disparar muitas requisições por segundo
   * @param {Function} func 
   * @param {number} delay 
   */
  function debounce(func, delay = 350) {
    let timeoutId;
    return function (...args) {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        func.apply(this, args);
      }, delay);
    };
  }

  /**
   * Altera a exibição dos estados do card
   * @param {'empty' | 'loading' | 'error' | 'success'} state 
   */
  function showState(state) {
    stateEmpty.classList.add('hidden');
    stateLoading.classList.add('hidden');
    stateError.classList.add('hidden');
    stateSuccess.classList.add('hidden');

    if (state === 'empty') stateEmpty.classList.remove('hidden');
    if (state === 'loading') stateLoading.classList.remove('hidden');
    if (state === 'error') stateError.classList.remove('hidden');
    if (state === 'success') stateSuccess.classList.remove('hidden');
  }

  /**
   * Busca as informações do usuário na API do GitHub
   * @param {string} username 
   */
  async function fetchGitHubUser(username) {
    const trimmedUser = username.trim();

    // Se o campo estiver vazio
    if (!trimmedUser) {
      showState('empty');
      clearBtn.classList.add('hidden');
      return;
    }

    clearBtn.classList.remove('hidden');

    // Se já estiver no cache, usa o resultado salvo
    if (cache.has(trimmedUser.toLowerCase())) {
      renderUserData(cache.get(trimmedUser.toLowerCase()));
      return;
    }

    // Cancelar requisição anterior se ainda estiver em andamento
    if (currentAbortController) {
      currentAbortController.abort();
    }
    currentAbortController = new AbortController();

    showState('loading');

    try {
      const response = await fetch(`https://api.github.com/users/${encodeURIComponent(trimmedUser)}`, {
        signal: currentAbortController.signal
      });

      if (!response.ok) {
        if (response.status === 404) {
          throw new Error('Usuário não encontrado.');
        } else if (response.status === 403) {
          throw new Error('Limite de requisições excedido. Tente novamente mais tarde.');
        } else {
          throw new Error('Erro ao buscar usuário.');
        }
      }

      const data = await response.json();
      
      // Salva no cache
      cache.set(trimmedUser.toLowerCase(), data);
      
      renderUserData(data);
    } catch (error) {
      // Ignorar erros decorrentes de requisição cancelada (abort)
      if (error.name === 'AbortError') return;

      errorMessage.textContent = error.message || 'Erro ao buscar perfil.';
      showState('error');
    }
  }

  /**
   * Preenche os dados no card
   * @param {Object} data 
   */
  function renderUserData(data) {
    // Pré-carrega a imagem para transição suave
    const tempImg = new Image();
    tempImg.src = data.avatar_url;

    tempImg.onload = () => {
      avatarImg.src = data.avatar_url;
      avatarImg.alt = `Foto de perfil de ${data.name || data.login}`;
      userName.textContent = data.name || data.login;
      userLogin.textContent = `@${data.login}`;
      userBio.textContent = data.bio || 'Este usuário não possui bio pública no GitHub.';
      statRepos.textContent = data.public_repos.toLocaleString('pt-BR');
      statFollowers.textContent = data.followers.toLocaleString('pt-BR');
      statFollowing.textContent = data.following.toLocaleString('pt-BR');
      profileLink.href = data.html_url;

      showState('success');
    };

    tempImg.onerror = () => {
      errorMessage.textContent = 'Erro ao carregar a imagem de avatar.';
      showState('error');
    };
  }

  // Event Listener com Debounce no input
  const handleInput = debounce((e) => {
    fetchGitHubUser(e.target.value);
  }, 350);

  input.addEventListener('input', handleInput);

  // Botão de limpar campo
  clearBtn.addEventListener('click', () => {
    input.value = '';
    input.focus();
    clearBtn.classList.add('hidden');
    showState('empty');
    if (currentAbortController) {
      currentAbortController.abort();
    }
  });
});
