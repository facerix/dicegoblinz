CREATE TABLE rooms (
    code CHAR(12) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
    name VARCHAR(60) NOT NULL
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4;

CREATE TABLE rolls (
    roll_number BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    room CHAR(12) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    result JSON NOT NULL,
    UNIQUE KEY rolls_room_id (room, id),
    KEY rolls_room_number (room, roll_number)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4;
