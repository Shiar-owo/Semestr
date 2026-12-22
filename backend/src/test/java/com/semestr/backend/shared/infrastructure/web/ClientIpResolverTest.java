package com.semestr.backend.shared.infrastructure.web;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;

class ClientIpResolverTest {

    @Test
    void ignoresEdgeHeadersWhenTrustedEdgeHeadersDisabledAndUsesCanonicalRemoteAddr() {
        ClientIpResolver resolver = new ClientIpResolver(false);

        MockHttpServletRequest ipv4Request = new MockHttpServletRequest();
        ipv4Request.setRemoteAddr("198.51.100.10");
        ipv4Request.addHeader("True-Client-IP", "203.0.113.1");
        ipv4Request.addHeader("CF-Connecting-IP", "203.0.113.2");
        assertThat(resolver.resolve(ipv4Request)).isEqualTo("198.51.100.10");

        MockHttpServletRequest compressedIpv6 = new MockHttpServletRequest();
        compressedIpv6.setRemoteAddr("2001:DB8::1");

        MockHttpServletRequest bracketedExpandedIpv6 = new MockHttpServletRequest();
        bracketedExpandedIpv6.setRemoteAddr("[2001:0db8:0:0:0:0:0:1]");

        assertThat(resolver.resolve(compressedIpv6))
                .isEqualTo("2001:db8:0:0:0:0:0:1")
                .isEqualTo(resolver.resolve(bracketedExpandedIpv6));

        MockHttpServletRequest scopedIpv6 = new MockHttpServletRequest();
        scopedIpv6.setRemoteAddr("fe80::1%eth0");
        assertThat(resolver.resolve(scopedIpv6)).isEqualTo("fe80:0:0:0:0:0:0:1");

        MockHttpServletRequest ipv4Mapped = new MockHttpServletRequest();
        ipv4Mapped.setRemoteAddr("::ffff:203.0.113.50");
        assertThat(resolver.resolve(ipv4Mapped)).isEqualTo("203.0.113.50");
    }

    @Test
    void returnsUnknownForNullBlankHostnamesOctalOrControlCharacters() {
        ClientIpResolver resolver = new ClientIpResolver(false);

        assertThat(resolver.resolve(null)).isEqualTo("unknown");

        for (String invalid : new String[]{
                "",
                "   ",
                "evil.example.com",
                "010.0.0.1",
                "127.0.0.1\r\nx",
                "%eth0",
                "999.0.0.1",
                "2001:db8::zzzz"
        }) {
            MockHttpServletRequest request = new MockHttpServletRequest();
            request.setRemoteAddr(invalid);
            assertThat(resolver.resolve(request)).as("input=%s", invalid).isEqualTo("unknown");
        }
    }

    @Test
    void usesValidSingleValueEdgeHeadersInPriorityOrderWhenEnabled() {
        ClientIpResolver resolver = new ClientIpResolver(true);

        MockHttpServletRequest bothHeaders = new MockHttpServletRequest();
        bothHeaders.setRemoteAddr("10.0.0.5");
        bothHeaders.addHeader("True-Client-IP", "203.0.113.10");
        bothHeaders.addHeader("CF-Connecting-IP", "203.0.113.20");
        assertThat(resolver.resolve(bothHeaders)).isEqualTo("203.0.113.10");

        MockHttpServletRequest cfOnly = new MockHttpServletRequest();
        cfOnly.setRemoteAddr("10.0.0.5");
        cfOnly.addHeader("CF-Connecting-IP", "203.0.113.20");
        assertThat(resolver.resolve(cfOnly)).isEqualTo("203.0.113.20");

        MockHttpServletRequest malformedEdgeHeaders = new MockHttpServletRequest();
        malformedEdgeHeaders.setRemoteAddr("198.51.100.42");
        malformedEdgeHeaders.addHeader("True-Client-IP", "203.0.113.1, 198.51.100.2");
        malformedEdgeHeaders.addHeader("CF-Connecting-IP", "not-an-ip.example.com");
        assertThat(resolver.resolve(malformedEdgeHeaders)).isEqualTo("198.51.100.42");
    }
}
