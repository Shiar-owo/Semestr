package com.semestr.backend.calendar.infrastructure.adapter.in.web;

import com.semestr.backend.calendar.domain.model.IcsCalendarFeed;
import com.semestr.backend.calendar.domain.port.in.GetIcsFeedUseCase;
import com.semestr.backend.shared.api.ApiErrorResponse;
import com.semestr.backend.shared.infrastructure.web.ClientIpResolver;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import java.nio.charset.StandardCharsets;
import org.springframework.http.CacheControl;
import org.springframework.http.ContentDisposition;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Tag(name = "Calendario", description = "Suscripción privada de solo lectura en formato iCalendar (RFC 5545)")
public class CalendarFeedController {

    private static final MediaType TEXT_CALENDAR_UTF8 =
            new MediaType("text", "calendar", StandardCharsets.UTF_8);

    private final GetIcsFeedUseCase getIcsFeedUseCase;
    private final ClientIpResolver clientIpResolver;

    public CalendarFeedController(
            GetIcsFeedUseCase getIcsFeedUseCase,
            ClientIpResolver clientIpResolver
    ) {
        this.getIcsFeedUseCase = getIcsFeedUseCase;
        this.clientIpResolver = clientIpResolver;
    }

    @GetMapping(
            path = "/api/v1/calendar/{token}.ics",
            produces = "text/calendar;charset=UTF-8"
    )
    @Operation(
            summary = "Descargar feed ICS privado de solo lectura",
            description = "Autenticación exclusivamente mediante el token secreto de la URL (sin sesión JWT). Devuelve todas las actividades pendientes no eliminadas del usuario en formato RFC 5545 y aplica rate limiting (VIS-10, RN-12, CA-13, RNF-21)."
    )
    @ApiResponses({
            @ApiResponse(
                    responseCode = "200",
                    description = "Feed iCalendar generado correctamente",
                    content = @Content(mediaType = "text/calendar")
            ),
            @ApiResponse(
                    responseCode = "404",
                    description = "Token inválido, inexistente o revocado",
                    content = @Content(
                            mediaType = MediaType.APPLICATION_JSON_VALUE,
                            schema = @Schema(implementation = ApiErrorResponse.class)
                    )
            ),
            @ApiResponse(
                    responseCode = "429",
                    description = "Límite de peticiones excedido",
                    content = @Content(
                            mediaType = MediaType.APPLICATION_JSON_VALUE,
                            schema = @Schema(implementation = ApiErrorResponse.class)
                    )
            )
    })
    public ResponseEntity<String> getCalendarFeed(
            @PathVariable String token,
            HttpServletRequest request
    ) {
        String clientKey = clientIpResolver.resolve(request);
        IcsCalendarFeed feed = getIcsFeedUseCase.getIcsFeed(token, clientKey);

        return ResponseEntity.ok()
                .contentType(TEXT_CALENDAR_UTF8)
                .header(
                        "Content-Disposition",
                        ContentDisposition.inline().filename("semestr.ics").build().toString()
                )
                .cacheControl(CacheControl.noCache().noStore().cachePrivate())
                .body(feed.content());
    }
}
