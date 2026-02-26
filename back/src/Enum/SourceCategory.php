<?php

declare(strict_types=1);

namespace App\Enum;

enum SourceCategory: string
{
    case ORDINARY = 'ORDINARY';
    case EXCEPTIONAL = 'EXCEPTIONAL';
}
