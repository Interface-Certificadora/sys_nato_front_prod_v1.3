"use client";
import { Badge, HStack, Icon, Tooltip } from "@chakra-ui/react";
import { FiEdit3, FiShield } from "react-icons/fi";

interface Props {
  /** "qualified" | "simple" (campo type do envelope) */
  tipo?: string | null;
  size?: "sm" | "md";
}

/**
 * Selo do tipo de assinatura do envelope NatoSign.
 * Qualificada = certificado digital ICP-Brasil; Simples = sem certificado.
 */
export default function TipoAssinaturaBadge({ tipo, size = "sm" }: Props) {
  const qualificada = tipo !== "simple";
  return (
    <Tooltip
      hasArrow
      label={
        qualificada
          ? "Assinatura qualificada: feita com certificado digital ICP-Brasil"
          : "Assinatura simples: eletrônica, sem certificado digital"
      }
    >
      <Badge
        variant="subtle"
        colorScheme={qualificada ? "green" : "orange"}
        fontSize={size === "md" ? "sm" : "2xs"}
        px={size === "md" ? 3 : 2}
        py={size === "md" ? 1 : 0.5}
        borderRadius="md"
        textTransform="none"
        w="fit-content"
      >
        <HStack spacing={1}>
          <Icon as={qualificada ? FiShield : FiEdit3} />
          <span>{qualificada ? "Qualificada (ICP-Brasil)" : "Simples"}</span>
        </HStack>
      </Badge>
    </Tooltip>
  );
}
