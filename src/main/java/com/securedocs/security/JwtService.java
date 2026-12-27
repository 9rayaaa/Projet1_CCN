package com.securedocs.security;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.securedocs.model.User;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Map;

@Service
public class JwtService {

    private static final String HMAC_ALGORITHM = "HmacSHA256";
    private static final String JWT_ALGORITHM = "HS256";
    private static final TypeReference<Map<String, Object>> CLAIMS_TYPE = new TypeReference<>() {};

    private final ObjectMapper mapper = new ObjectMapper();
    private final byte[] secret;
    private final long expirationSeconds;

    public JwtService(@Value("${app.jwt.secret}") String secret,
                      @Value("${app.jwt.expiration-seconds:86400}") long expirationSeconds) {
        if (secret == null || secret.length() < 32) {
            throw new IllegalStateException("app.jwt.secret must be at least 32 characters long");
        }
        this.secret = secret.getBytes(StandardCharsets.UTF_8);
        this.expirationSeconds = expirationSeconds;
    }

    public String generateToken(User user) {
        try {
            Map<String, Object> header = new LinkedHashMap<>();
            header.put("alg", JWT_ALGORITHM);
            header.put("typ", "JWT");

            long now = System.currentTimeMillis() / 1000;
            Map<String, Object> payload = new LinkedHashMap<>();
            payload.put("sub", user.getUsername());
            payload.put("uid", user.getId());
            payload.put("iat", now);
            payload.put("exp", now + expirationSeconds);

            String encodedHeader = base64Url(mapper.writeValueAsBytes(header));
            String encodedPayload = base64Url(mapper.writeValueAsBytes(payload));
            String signature = sign(encodedHeader + "." + encodedPayload);
            return encodedHeader + "." + encodedPayload + "." + signature;
        } catch (Exception e) {
            throw new IllegalStateException("Token generation failed", e);
        }
    }

    public Map<String, Object> parse(String token) {
        if (token == null) {
            return null;
        }
        try {
            String[] parts = token.split("\\.");
            if (parts.length != 3) {
                return null;
            }

            byte[] headerJson = Base64.getUrlDecoder().decode(parts[0]);
            Map<String, Object> header = mapper.readValue(headerJson, CLAIMS_TYPE);
            if (!JWT_ALGORITHM.equals(header.get("alg"))) {
                return null;
            }

            String signingInput = parts[0] + "." + parts[1];
            byte[] expectedSignature = Base64.getUrlDecoder().decode(sign(signingInput));
            byte[] providedSignature = Base64.getUrlDecoder().decode(parts[2]);
            if (!MessageDigest.isEqual(expectedSignature, providedSignature)) {
                return null;
            }

            byte[] payloadJson = Base64.getUrlDecoder().decode(parts[1]);
            Map<String, Object> claims = mapper.readValue(payloadJson, CLAIMS_TYPE);

            Object expiration = claims.get("exp");
            if (!(expiration instanceof Number) || ((Number) expiration).longValue() <= System.currentTimeMillis() / 1000) {
                return null;
            }
            if (!(claims.get("sub") instanceof String) || ((String) claims.get("sub")).isBlank()) {
                return null;
            }
            return claims;
        } catch (Exception e) {
            return null;
        }
    }

    private String sign(String data) throws Exception {
        Mac mac = Mac.getInstance(HMAC_ALGORITHM);
        mac.init(new SecretKeySpec(secret, HMAC_ALGORITHM));
        return base64Url(mac.doFinal(data.getBytes(StandardCharsets.UTF_8)));
    }

    private String base64Url(byte[] bytes) {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }
}
