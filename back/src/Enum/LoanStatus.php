<?php

declare(strict_types=1);

namespace App\Enum;

enum LoanStatus: string
{
    case REQUESTED = 'REQUESTED';
    case APPROVED = 'APPROVED';
    case REJECTED = 'REJECTED';
    case DISBURSED = 'DISBURSED';
    case CLOSED = 'CLOSED';
}
