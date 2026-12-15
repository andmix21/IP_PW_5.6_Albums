// Базовый адрес API, к которому идут обращения за всеми данными
const API = 'https://jsonplaceholder.typicode.com';

// Ссылки на элементы страницы: выпадающий список альбомов, строка состояния, карточка автора и блок с фотографиями
const albumSelect = document.getElementById('albumSelect');
const summary = document.getElementById('summary');
const authorCard = document.getElementById('authorCard');
const authorName = document.getElementById('authorName');
const authorUsername = document.getElementById('authorUsername');
const authorEmail = document.getElementById('authorEmail');
const photosHeading = document.getElementById('photosHeading');
const photosGrid = document.getElementById('photosGrid');

// Хранилище для загруженного списка альбомов
let albums = [];

// Счетчик запросов: каждый новый запрос получает свой номер.
// Защита от «хвостов» при быстром переключении альбомов (задание 5): ответ устаревшего запроса игнорируется и не попадает на экран
let requestId = 0;

// Задание 1: универсальная функция запроса через fetch с обязательной проверкой response.ok (для всех запросов в коде)
function fetchJSON(url) {
    return fetch(url).then(response => {
        // fetch не считает статус 404/500 ошибкой - проверка вручную
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }
        // Успешный ответ - возврат разобранного JSON
        return response.json();
    });
}

// Заполнение выпадающего списка альбомами
function renderAlbums() {
    // Очистка списка перед заполнением
    albumSelect.innerHTML = '';
    // Служебный пункт-подсказка: value пустой, поэтому под него не подойдет ни один реальный альбом
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = 'Выберите альбом...';
    albumSelect.appendChild(placeholder);
    // Пункт для каждого альбома: в value - id, на экране - название
    albums.forEach(album => {
        const option = document.createElement('option');
        option.value = album.id;
        option.textContent = album.title;
        albumSelect.appendChild(option);
    });
}

// Задания 2 и 7: вывод карточки автора и счетчика фотографий рядом с его именем
function renderAuthor(user, total) {
    authorName.textContent = user.name;
    authorUsername.textContent = user.username;
    authorEmail.textContent = user.email;
    // Строка состояния: Автор: Имя - N фотографий
    summary.textContent = `Автор: ${user.name} - ${total} фотографий`;
    // Отображение карточки автора
    authorCard.hidden = false;
}

// Задания 3 и 6: отрисовка фотографий альбома в виде сетки. Каждая миниатюра обернута в ссылку на полноразмерное изображение
function renderPhotos(photos) {
    // Полная очистка сетки, чтобы фото прошлого альбома не смешивались с новыми
    photosGrid.innerHTML = '';

    photos.forEach(photo => {
        // Ссылка-обертка: ведет на полное изображение, открывается в новой вкладке
        const link = document.createElement('a');
        link.className = 'photo-card';
        link.href = photo.url;
        link.target = '_blank';
        // Защита: без noopener новая вкладка могла бы управлять исходной страницей через window.opener
        link.rel = 'noopener noreferrer';

        // Миниатюра: lazy-загрузка - браузер грузит картинку, только когда она попадает в область видимости
        const img = document.createElement('img');
        img.src = photo.thumbnailUrl;
        img.alt = photo.title;
        img.loading = 'lazy';

        // Подпись под миниатюрой
        const caption = document.createElement('span');
        caption.className = 'photo-title';
        caption.textContent = photo.title;

        // Сборка карточки и добавление в сетку
        link.append(img, caption);
        photosGrid.appendChild(link);
    });
}

// Задание 5: очистка старого содержимого перед выводом нового - на экране не остаются данные предыдущего альбома
function clearResults() {
    authorCard.hidden = true;
    photosHeading.hidden = true;
    photosGrid.innerHTML = '';
}

// Задания 3-4: загрузка данных альбома - автор и фото запрашиваются параллельно через Promise.all
async function loadAlbumData(albumId) {
    // Поиск выбранного альбома по id
    // Для пустого value (подсказка «Выберите альбом...») совпадений не будет - экран сбрасывается в стартовое состояние
    const album = albums.find(item => item.id === Number(albumId));

    if (!album) {
        clearResults();
        summary.textContent = 'Выберите альбом, чтобы увидеть автора и фотографии';
        return;
    }

    // Присвоение запросу номера (увеличение общего счетчика): так определяется, актуален ли еще этот запрос
    const current = ++requestId;

    // Сброс экрана и отображение статуса загрузки
    clearResults();
    summary.textContent = 'Загрузка...';


    try {
        // Оба запроса уходят одновременно, общее время ожидания - как у самого медленного из них, а не сумма двух
        const [user, photos] = await Promise.all([
            fetchJSON(`${API}/users/${album.userId}`),
            fetchJSON(`${API}/photos?albumId=${album.id}`)
        ]);

        // Пока пользователь ждал ответ, выбрал другой альбом - номер запроса устарел, данные не показываются
        if (current !== requestId) return;

        renderAuthor(user, photos.length);
        renderPhotos(photos);
        photosHeading.hidden = false;
    }
    catch (error) {
        // Ошибка устаревшего запроса не отображается, чтобы не затерлась успешная загрузка нового альбома
        if (current !== requestId) return;
        summary.textContent = `Ошибка: ${error.message}`;
    }
}

// Задание 1: стартовая загрузка списка альбомов
async function init() {
    summary.textContent = 'Загрузка...';

    try {
        // Список альбомов грузится один раз и кэшируется в albums
        albums = await fetchJSON(`${API}/albums`);

        // Селектор разблокируется только после успешной загрузки: до этого пользователь не может ничего выбрать
        albumSelect.disabled = false;
        renderAlbums();
        summary.textContent = 'Выберите альбом, чтобы увидеть автора и фотографии';
    }
    catch (error) {
        summary.textContent = `Ошибка: ${error.message}`;
    }
}

// Обработчик: при выборе альбома происходит загрузка его данных
albumSelect.addEventListener('change', event => {
    loadAlbumData(event.target.value);
});

// Точка входа: запуск приложения
init();