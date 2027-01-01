<?php
declare(strict_types=1);

const JS_WHITESPACE = '[\x{0009}-\x{000D}\x{0020}\x{00A0}\x{1680}\x{2000}-\x{200A}\x{2028}\x{2029}\x{202F}\x{205F}\x{3000}\x{FEFF}]';

final class RoomRequestError extends RuntimeException
{
}

function readBody(): stdClass
{
    $contentType = explode(';', $_SERVER['CONTENT_TYPE'] ?? '', 2)[0];
    if ($contentType !== 'application/json') {
        throw new RoomRequestError('Send a JSON request.', 415);
    }

    $body = file_get_contents('php://input', false, null, 0, 4097);
    if ($body === false) {
        throw new RuntimeException('Could not read the request body.');
    }
    if (strlen($body) > 4096) {
        throw new RoomRequestError('Request is too large.', 413);
    }

    try {
        $fields = json_decode($body, flags: JSON_THROW_ON_ERROR);
    } catch (JsonException) {
        throw new RoomRequestError('Invalid JSON request.', 400);
    }
    if (!$fields instanceof stdClass) {
        throw new RoomRequestError('Expected a JSON object.', 400);
    }
    return $fields;
}

function trimText(string $value): string
{
    return preg_replace('/\A' . JS_WHITESPACE . '+|' . JS_WHITESPACE . '+\z/u', '', $value);
}

function limitText(string $value, int $limit): string
{
    // Match the browser's UTF-16 limits while keeping whole characters in UTF-8.
    preg_match_all('/./su', $value, $characters);
    $text = '';
    foreach ($characters[0] as $character) {
        $limit -= strlen($character) === 4 ? 2 : 1;
        if ($limit < 0) {
            break;
        }
        $text .= $character;
    }
    return $text;
}

function requireText(mixed $value, string $field, int $limit): string
{
    $text = is_string($value) ? trimText($value) : '';
    if ($text === '' || $text !== limitText($text, $limit)) {
        throw new RoomRequestError("Enter a {$field} with up to {$limit} characters.", 400);
    }
    return $text;
}

function openDatabase(): PDO
{
    $path = getenv('DICE_DB_CONFIG');
    if ($path === false) {
        $path = dirname(__DIR__, 2) . '/dicegoblinz-db.php';
    }
    if (!is_readable($path)) {
        throw new RuntimeException('Room database configuration is missing or unreadable.');
    }

    $config = require $path;
    return new PDO($config['dsn'] . ';charset=utf8mb4', $config['user'], $config['password'], [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
}

function isDuplicateKey(PDOException $error): bool
{
    return ($error->errorInfo[1] ?? null) === 1062;
}

function createRoom(PDO $database, string $name): array
{
    $insert = $database->prepare('INSERT INTO rooms (code, name) VALUES (?, ?)');
    while (true) {
        $code = strtoupper(bin2hex(random_bytes(6)));
        try {
            $insert->execute([$code, $name]);
            return ['code' => $code, 'name' => $name, 'rolls' => []];
        } catch (PDOException $error) {
            if (!isDuplicateKey($error)) {
                throw $error;
            }
        }
    }
}

function roomName(PDO $database, string $code, bool $lock = false): ?string
{
    $query = 'SELECT name FROM rooms WHERE code = ?';
    $statement = $database->prepare($lock ? $query . ' FOR UPDATE' : $query);
    $statement->execute([$code]);
    $name = $statement->fetchColumn();
    return $name === false ? null : $name;
}

function roomSnapshot(PDO $database, string $code, string $name): array
{
    $statement = $database->prepare(
        'SELECT result FROM rolls WHERE room = ? ORDER BY roll_number DESC LIMIT 50'
    );
    $statement->execute([$code]);
    $rolls = array_map(
        static fn(string $result): stdClass => json_decode($result, flags: JSON_THROW_ON_ERROR),
        $statement->fetchAll(PDO::FETCH_COLUMN)
    );
    return ['code' => $code, 'name' => $name, 'rolls' => $rolls];
}

function makeRoll(stdClass $fields): array
{
    $id = $fields->id ?? null;
    if (!is_string($id) || !preg_match('/\A[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\z/i', $id)) {
        throw new RoomRequestError('Invalid roll ID.', 400);
    }

    $expression = requireText($fields->expression ?? null, 'dice expression', 30);
    $space = JS_WHITESPACE . '*';
    $pattern = '/\A([0-9]{0,3})d(4|6|8|10|12|20|100|%)(?:' . $space . '([+-])' . $space . '([0-9]{1,3}))?\z/iu';
    if (!preg_match($pattern, $expression, $match)) {
        throw new RoomRequestError('Use a dice expression like 2d6+3.', 400);
    }
    $count = $match[1] === '' ? 1 : (int) $match[1];
    if ($count < 1 || $count > 100) {
        throw new RoomRequestError('Use a dice expression like 2d6+3.', 400);
    }

    $sides = $match[2] === '%' ? 100 : (int) $match[2];
    $modifier = (int) ($match[4] ?? 0) * (($match[3] ?? '') === '-' ? -1 : 1);
    $player = requireText($fields->player ?? null, 'display name', 60);
    $label = $fields->label ?? '';
    $dice = [];
    for ($i = 0; $i < $count; $i++) {
        $dice[] = random_int(1, $sides);
    }

    return [
        'id' => $id,
        'player' => $player,
        'label' => is_string($label) ? limitText(trimText($label), 80) : '',
        'expression' => $count . 'd' . $sides . ($modifier === 0 ? '' : sprintf('%+d', $modifier)),
        'dice' => $dice,
        'total' => array_sum($dice) + $modifier,
        'time' => (int) floor(microtime(true) * 1000),
    ];
}

function submitRoll(PDO $database, string $code, stdClass $fields): array
{
    $database->beginTransaction();
    try {
        // Hold the room lock until commit so the visible history advances in insertion order.
        $name = roomName($database, $code, lock: true);
        if ($name === null) {
            throw new RoomRequestError('Room not found.', 404);
        }

        $roll = makeRoll($fields);
        $insert = $database->prepare('INSERT INTO rolls (room, id, result) VALUES (?, ?, ?)');
        $status = 201;
        try {
            $insert->execute([$code, $roll['id'], json_encode($roll, JSON_THROW_ON_ERROR)]);
        } catch (PDOException $error) {
            if (!isDuplicateKey($error)) {
                throw $error;
            }
            $status = 200;
        }

        $snapshot = roomSnapshot($database, $code, $name);
        $database->commit();
        return [$status, $snapshot];
    } catch (Throwable $error) {
        if ($database->inTransaction()) {
            $database->rollBack();
        }
        throw $error;
    }
}

function handleRoomRequest(): array
{
    $path = explode('?', $_SERVER['REQUEST_URI'] ?? '', 2)[0];
    $method = $_SERVER['REQUEST_METHOD'] ?? '';
    if ($path === '/api/rooms' && $method === 'POST') {
        $name = requireText(readBody()->name ?? null, 'room name', 60);
        return [201, createRoom(openDatabase(), $name)];
    }

    if (!preg_match('~\A/api/rooms/([a-f0-9]{12})(/rolls)?\z~i', $path, $match)) {
        throw new RoomRequestError('Room endpoint not found.', 404);
    }
    $code = strtoupper($match[1]);
    $isRollPath = isset($match[2]);
    if ($method === 'GET' && !$isRollPath) {
        $database = openDatabase();
        $name = roomName($database, $code);
        if ($name === null) {
            throw new RoomRequestError('Room not found. Check your invite or room code.', 404);
        }
        return [200, roomSnapshot($database, $code, $name)];
    }
    if ($method !== 'POST' || !$isRollPath) {
        throw new RoomRequestError('Method not allowed.', 405);
    }
    $fields = readBody();
    return submitRoll(openDatabase(), $code, $fields);
}

ini_set('display_errors', '0');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
try {
    [$status, $payload] = handleRoomRequest();
    $body = json_encode($payload, JSON_THROW_ON_ERROR);
    http_response_code($status);
    echo $body;
} catch (RoomRequestError $error) {
    http_response_code($error->getCode());
    echo json_encode(['error' => $error->getMessage()], JSON_THROW_ON_ERROR);
} catch (Throwable $error) {
    error_log('Room API failed: ' . $error->getMessage());
    http_response_code(500);
    echo '{"error":"The dice room encountered a server error."}';
}
