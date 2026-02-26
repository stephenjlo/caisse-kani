<?php

declare(strict_types=1);

namespace App\Enum;

enum MovementType: string
{
    case ENTRY = 'ENTRY';
    case EXIT = 'EXIT';
}
