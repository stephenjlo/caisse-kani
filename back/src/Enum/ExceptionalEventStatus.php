<?php

declare(strict_types=1);

namespace App\Enum;

enum ExceptionalEventStatus: string
{
    case OPEN = 'OPEN';
    case CLOSED = 'CLOSED';
}
