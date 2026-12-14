// package com.ticketmanagement.repository;

// import com.ticketmanagement.entity.EndpointDevice;
// import org.springframework.data.jpa.repository.JpaRepository;
// import org.springframework.stereotype.Repository;

// import java.util.List;
// import java.util.Optional;

// @Repository
// public interface EndpointDeviceRepository
//         extends JpaRepository<EndpointDevice, Long> {

//     Optional<EndpointDevice> findByDeviceId(String deviceId);

//     Optional<EndpointDevice> findByDeviceIdAndUser_Id(
//             String deviceId,
//             Long userId
//     );

//     List<EndpointDevice> findByUser_IdOrderByRegisteredAtDesc(
//             Long userId
//     );
// }

package com.ticketmanagement.repository;

import com.ticketmanagement.entity.EndpointDevice;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface EndpointDeviceRepository
        extends JpaRepository<EndpointDevice, Long> {

    Optional<EndpointDevice> findByDeviceId(
            String deviceId
    );

    Optional<EndpointDevice> findByDeviceIdAndUser_Id(
            String deviceId,
            Long userId
    );

    List<EndpointDevice> findByUser_IdOrderByRegisteredAtDesc(
            Long userId
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT d
            FROM EndpointDevice d
            WHERE d.deviceId = :deviceId
            """)
    Optional<EndpointDevice> findByDeviceIdForUpdate(
            @Param("deviceId") String deviceId
    );
}