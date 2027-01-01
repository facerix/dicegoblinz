<?php
declare(strict_types=1);

$path = rawurldecode(explode('?', $_SERVER['REQUEST_URI'] ?? '', 2)[0]);
if (preg_match('~\A/api(?:/|\z)~i', $path)) {
    require dirname(__DIR__) . '/dist/api/rooms.php';
    return true;
}

if (stripos($path, '.php') !== false) {
    http_response_code(404);
    return true;
}

return false;
