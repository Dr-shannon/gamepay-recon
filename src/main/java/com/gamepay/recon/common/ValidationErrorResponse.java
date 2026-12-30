package com.gamepay.recon.common;

import java.util.List;

public record ValidationErrorResponse(String code, String message, List<String> errors) {
}
